#!/usr/bin/env bash
set -euo pipefail

# Run in a disposable container without networking or the Docker socket.
if [[ ! -f /.dockerenv || -e /etc/asistenciaqr || -S /var/run/docker.sock ]]; then
    echo 'Run this test in a fresh Docker container without the Docker socket.' >&2
    exit 1
fi
mkdir -p /etc/asistenciaqr /run/lock /var/lib/asistenciaqr-cd /tmp/fake-bin
export PATH="/tmp/fake-bin:$PATH"
export old="ghcr.io/josechocce/asistenciaqr@sha256:$(printf '%064x' 2)"
export digest=sha256:0000000000000000000000000000000000000000000000000000000000000001
export approved="ghcr.io/josechocce/asistenciaqr@$digest"

cat >/tmp/fake-bin/docker <<'MOCK'
#!/bin/bash
set -eu
case "$1" in
    compose)
        if [[ " $* " == *' run '* ]]; then
            [[ "$scenario" == migration_approved ]]
            if [[ "${@: -1}" == db:migrate ]]; then
                [[ -e /tmp/backup-verified ]]
                touch /tmp/migration-applied
            else
                printf '%s\n' '[Migrator] Estado de migraciones:'
                if [[ -e /tmp/migration-applied ]]; then
                    printf '  - %s: APLICADA (synthetic)\n' 056_staff_invitation_delivery
                else
                    printf '  - %s: PENDIENTE\n' 056_staff_invitation_delivery
                fi
            fi
            exit
        fi
        if [[ "$scenario" == mail_success ]]; then
            [[ " $* " == *' -f /etc/asistenciaqr/compose.identity-mail.yml '* ]]
        else
            [[ " $* " != *' -f /etc/asistenciaqr/compose.identity-mail.yml '* ]]
        fi
        if [[ "$scenario" == telegram_success ]]; then
            [[ " $* " == *' -f /etc/asistenciaqr/compose.telegram.yml '* ]]
        else
            [[ " $* " != *' -f /etc/asistenciaqr/compose.telegram.yml '* ]]
        fi
        if [[ " $* " == *' ps -q '* ]]; then printf '%s\n' "${@: -1}"; exit; fi
        [[ " $* " == *' up '* && " $* " == *' web gate-worker '* ]]
        if [[ "$scenario" == mail_success ]]; then
            [[ " $* " == *' web gate-worker identity-mail-worker '* ]]
        fi
        if [[ "$scenario" == telegram_success ]]; then
            [[ " $* " == *' web gate-worker telegram-notify-worker '* ]]
        fi
        if [[ "$ASISTENCIAQR_IMAGE" == "$old" ]]; then test -f /tmp/previous-available; fi
        printf '%s\n' "$ASISTENCIAQR_IMAGE" | tee /tmp/running >>/tmp/rollouts
        ;;
    inspect) printf '%s true\n' "$(cat /tmp/running)" ;;
    logs)
        [[ "${@: -1}" == gate-worker ]]
        printf '%s\n' '{"worker":"gate-closure"}'
        ;;
    --config)
        case "${@: -1}" in
            "$old")
                [[ "$scenario" != missing_unavailable ]] || exit 1
                touch /tmp/previous-available
                ;;
            ghcr.io/josechocce/asistenciaqr:staging)
                touch /tmp/pulled
                if [[ "$scenario" == missing_recovered || "$scenario" == missing_unavailable || "$scenario" == failure ]]; then
                    rm -f /tmp/previous-available
                fi
                printf 'Digest: %s\n' "$digest"
                ;;
            *) exit 2 ;;
        esac
        ;;
    image)
        if [[ "${@: -1}" == "$old" ]]; then test -f /tmp/previous-available; fi
        echo linux/arm64
        ;;
    run)
        if [[ " $* " == *" $old "* ]]; then test -f /tmp/previous-available; fi
        if [[ "$scenario" == migration_approved && " $* " == *" $approved "* ]]; then
            if [[ " $* " == *'cat /app/db/automatic-migrations.sha256'* ]]; then
                echo 'def  ./056_staff_invitation_delivery.sql'
            else
                printf '%s\n' 'abc  ./fixed.sql' 'def  ./056_staff_invitation_delivery.sql' 'ghi  ./056_staff_invitation_delivery.down.sql' | LC_ALL=C sort
            fi
        elif [[ "$scenario" == migration && " $* " == *" $approved "* ]]; then
            echo 'def changed.sql'
        else
            echo 'abc  ./fixed.sql'
        fi
        ;;
    *) exit 2 ;;
esac
MOCK
cat >/tmp/fake-bin/curl <<'MOCK'
#!/bin/bash
[[ "$scenario" != failure || $(cat /tmp/running) == "$old" ]]
MOCK
chmod +x /tmp/fake-bin/docker /tmp/fake-bin/curl
cat >/tmp/fake-bin/systemctl <<'MOCK'
#!/bin/bash
[[ "$*" == 'start asistenciaqr-backup.service' && "$scenario" == migration_approved ]] || exit 1
touch /tmp/backup-verified
MOCK
chmod +x /tmp/fake-bin/systemctl

update=$(dirname "$0")/update.sh
bash -n "$update"
printf 'ASISTENCIAQR_IMAGE=ghcr.io/josechocce/asistenciaqr:staging\n' >/etc/asistenciaqr/staging.env
if bash "$update"; then exit 1; fi
[[ ! -e /tmp/pulled && ! -e /tmp/rollouts ]]
grep -Fx 'ASISTENCIAQR_IMAGE=ghcr.io/josechocce/asistenciaqr:staging' /etc/asistenciaqr/staging.env >/dev/null
echo CD_TEST_PASSED=mutable_reference
for scenario in success mail_success telegram_success migration migration_approved missing_recovered missing_unavailable failure; do
    export scenario
    rm -f /tmp/backup-verified /tmp/migration-applied
    printf 'DATABASE_MIGRATION_URL=postgresql://synthetic\n' >/etc/asistenciaqr/migration.env
    chmod 600 /etc/asistenciaqr/migration.env
    printf 'ASISTENCIAQR_IMAGE=%s\nAPP_URL=https://staging.invalid\n' "$old" >/etc/asistenciaqr/staging.env
    chmod 600 /etc/asistenciaqr/staging.env
    if [[ "$scenario" == mail_success ]]; then
        touch /etc/asistenciaqr/compose.identity-mail.yml
    else
        rm -f /etc/asistenciaqr/compose.identity-mail.yml
    fi
    if [[ "$scenario" == telegram_success ]]; then
        touch /etc/asistenciaqr/compose.telegram.yml
    else
        rm -f /etc/asistenciaqr/compose.telegram.yml
    fi
    printf '%s\n' "$old" > /tmp/running
    touch /tmp/previous-available
    : > /tmp/rollouts
    if bash "$update"; then
        [[ "$scenario" == success || "$scenario" == mail_success || "$scenario" == telegram_success || "$scenario" == migration_approved || "$scenario" == missing_recovered ]]
        if [[ "$scenario" == migration_approved ]]; then test -f /tmp/migration-applied; fi
        grep -Fx "ASISTENCIAQR_IMAGE=$approved" /etc/asistenciaqr/staging.env
        [[ $(cat /tmp/running) == "$approved" && $(cat /tmp/rollouts) == "$approved" ]]
    else
        [[ "$scenario" != success && "$scenario" != mail_success && "$scenario" != telegram_success && "$scenario" != migration_approved && "$scenario" != missing_recovered ]]
        grep -Fx "ASISTENCIAQR_IMAGE=$old" /etc/asistenciaqr/staging.env
        [[ $(cat /tmp/running) == "$old" ]]
        if [[ "$scenario" == migration || "$scenario" == missing_unavailable ]]; then
            test ! -s /tmp/rollouts
        else
            [[ $(wc -l </tmp/rollouts) == 2 ]]
            if bash "$update"; then exit 1; fi
            [[ $(wc -l </tmp/rollouts) == 2 ]]
        fi
    fi
    grep -Fx 'APP_URL=https://staging.invalid' /etc/asistenciaqr/staging.env >/dev/null
    [[ $(stat -c '%a' /etc/asistenciaqr/staging.env) == 600 ]]
    printf 'CD_TEST_PASSED=%s\n' "$scenario"
done
