#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

config=/etc/asistenciaqr
registry=ghcr.io/josechocce/asistenciaqr
runtime_env="$config/staging.env"
failed_release=/var/lib/asistenciaqr-cd/failed-digest
services=(web gate-worker)

exec 9>/run/lock/asistenciaqr-staging-update.lock
flock -n 9 || exit 0

compose_files=(-f "$config/compose.yml" -f "$config/compose.tls.yml")
if [[ -f "$config/compose.identity-mail.yml" ]]; then
  compose_files+=(-f "$config/compose.identity-mail.yml")
  services+=(identity-mail-worker)
fi
if [[ -f "$config/compose.telegram.yml" ]]; then
  compose_files+=(-f "$config/compose.telegram.yml")
  services+=(telegram-notify-worker)
fi

compose() {
  ASISTENCIAQR_IMAGE="$1" docker compose --project-directory "$config" \
    --env-file "$runtime_env" "${compose_files[@]}" "${@:2}"
}

verify_services() {
  local image=$1 service container worker
  for service in "${services[@]}"; do
    container=$(compose "$image" ps -q "$service") || return 1
    [[ -n "$container" ]] || return 1
    [[ $(docker inspect --format '{{.Config.Image}} {{.State.Running}}' "$container") == "$image true" ]] || return 1
    if [[ "$service" == gate-worker ]]; then worker=$container; fi
  done
  curl --fail --silent --max-time 5 http://127.0.0.1:3000/login >/dev/null || return 1
  docker logs --tail 100 "$worker" 2>&1 | awk '/"worker":"gate-closure"/ { found=1 } END { exit !found }'
}

migration_manifest() {
  docker run --pull never --rm --network none --entrypoint sh "$1" -ec '
    cd /app/db/migrations
    find . -type f -exec sha256sum {} + | LC_ALL=C sort
  '
}

apply_approved_migrations() {
  local policy additions line path approved_versions='' pending status
  [[ -s "$config/migration.env" && $(stat -c '%u:%a' "$config/migration.env") == 0:600 ]] || return 1
  [[ -z $(comm -23 <(printf '%s\n' "$old_migrations") <(printf '%s\n' "$new_migrations")) ]] || return 1
  additions=$(comm -13 <(printf '%s\n' "$old_migrations") <(printf '%s\n' "$new_migrations")) || return 1
  [[ -n "$additions" ]] || return 1
  policy=$(docker run --pull never --rm --network none --entrypoint sh "$candidate" -ec 'cat /app/db/automatic-migrations.sha256') || return 1
  while IFS= read -r line; do
    path=${line#*  }
    [[ "$path" =~ ^\./[0-9]{3}_[a-z0-9_]+(\.down)?\.sql$ ]] || return 1
    if [[ "$path" != *.down.sql ]]; then
      grep -Fxq -- "$line" <<<"$policy" || return 1
      approved_versions+=$'\n'"${path:2:-4}"
    fi
  done <<<"$additions"
  [[ -n "$approved_versions" ]] || return 1

  status=$(compose "$candidate" --env-file "$config/migration.env" --profile migration \
    run --rm --no-deps --pull never migrate npm run db:status 2>/dev/null) || return 1
  grep -Fq '[Migrator] Estado de migraciones:' <<<"$status" || return 1
  pending=$(sed -n 's/^  - \([a-z0-9_]*\): PENDIENTE$/\1/p' <<<"$status")
  [[ -n "$pending" ]] || return 0
  while IFS= read -r line; do
    grep -Fxq -- "$line" <<<"$approved_versions" || return 1
  done <<<"$pending"

  systemctl start asistenciaqr-backup.service || return 1
  compose "$candidate" --env-file "$config/migration.env" --profile migration \
    run --rm --no-deps --pull never migrate npm run db:migrate >/dev/null 2>&1 || return 1
  status=$(compose "$candidate" --env-file "$config/migration.env" --profile migration \
    run --rm --no-deps --pull never migrate npm run db:status 2>/dev/null) || return 1
  grep -Fq '[Migrator] Estado de migraciones:' <<<"$status" && ! grep -Fq ': PENDIENTE' <<<"$status"
}

mapfile -t configured_images < <(sed -n 's/^ASISTENCIAQR_IMAGE=//p' "$runtime_env")
if [[ ${#configured_images[@]} != 1 ]]; then
  echo 'The staging environment must define one image reference.' >&2
  exit 1
fi
previous=${configured_images[0]}
if [[ $previous != 'asistenciaqr-staging:arm64-staging-check' && ! $previous =~ ^ghcr\.io/josechocce/asistenciaqr@sha256:[0-9a-f]{64}$ ]]; then
  echo 'The running staging image must use its approved digest or the original local pilot image.' >&2
  exit 1
fi

ensure_previous_image() {
  if docker image inspect "$previous" >/dev/null 2>&1; then
    return
  fi
  if [[ $previous == "$registry@"* ]] &&
    docker --config "$config/cd-registry" pull --platform linux/arm64 "$previous" >/dev/null &&
    docker image inspect "$previous" >/dev/null 2>&1; then
    return
  fi
  echo "Staging update paused: cannot restore the previous image $previous." >&2
  return 1
}

# Reconcile an interrupted rollout against the last saved image.
if ! verify_services "$previous"; then
  ensure_previous_image
  compose "$previous" up -d --wait --wait-timeout 100 --pull never "${services[@]}"
  verify_services "$previous"
fi

pull_output=$(docker --config "$config/cd-registry" pull --platform linux/arm64 "$registry:staging")
digest=$(awk '/^Digest: sha256:/ { print $2 }' <<< "$pull_output")
[[ $digest =~ ^sha256:[0-9a-f]{64}$ ]]
candidate="$registry@$digest"
[[ $candidate != "$previous" ]] || exit 0
# Pulling the staging tag can remove the old digest reference from the local store.
ensure_previous_image
if [[ -f "$failed_release" && $(<"$failed_release") == "$digest" ]]; then
  echo 'Staging update paused: this digest already failed verification.' >&2
  exit 1
fi
[[ $(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$candidate") == linux/arm64 ]]

old_migrations=$(migration_manifest "$previous")
new_migrations=$(migration_manifest "$candidate")
if [[ -z "$old_migrations" || ( "$old_migrations" != "$new_migrations" && $(id -u) != 0 ) ]]; then
  echo 'Staging update paused: cannot verify the migration baseline.' >&2
  exit 1
fi
if [[ "$old_migrations" != "$new_migrations" ]] && ! apply_approved_migrations; then
  echo 'Staging update paused: migration approval, backup or database verification failed.' >&2
  exit 1
fi

replacement=$(mktemp "$config/.staging-image.XXXXXX")
rollback_required=false
finish() {
  local result=$?
  trap - EXIT
  rm -f -- "$replacement"
  if [[ $rollback_required == true ]] && grep -Fxq "ASISTENCIAQR_IMAGE=$previous" "$runtime_env"; then
    printf '%s\n' "$digest" > "$failed_release" || echo 'Could not save the rejected digest.' >&2
    echo "Restoring the previous image: $previous" >&2
    compose "$previous" up -d --wait --wait-timeout 100 --pull never "${services[@]}" && verify_services "$previous" \
      || echo 'Rollback health verification failed.' >&2
  fi
  exit "$result"
}
trap finish EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

awk -v image="$candidate" '/^ASISTENCIAQR_IMAGE=/ { $0="ASISTENCIAQR_IMAGE=" image } { print }' \
  "$runtime_env" > "$replacement"
chmod --reference="$runtime_env" "$replacement"
chown --reference="$runtime_env" "$replacement"

rollback_required=true
compose "$candidate" up -d --wait --wait-timeout 100 --pull never "${services[@]}"
verify_services "$candidate"
mv -f -- "$replacement" "$runtime_env"
rollback_required=false
printf 'Staging update verified for %s\n' "$candidate"
