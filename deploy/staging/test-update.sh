#!/usr/bin/env bash
set -euo pipefail

# Run in a disposable container without networking or the Docker socket.
if [[ ! -f /.dockerenv || -e /etc/asistenciaqr || -S /var/run/docker.sock ]]; then
    echo 'Run this test in a fresh Docker container without the Docker socket.' >&2
    exit 1
fi
mkdir -p /etc/asistenciaqr /run/lock /var/lib/asistenciaqr-cd /tmp/fake-bin
export PATH="/tmp/fake-bin:$PATH"
export old=asistenciaqr-staging:arm64-staging-check
export digest=sha256:0000000000000000000000000000000000000000000000000000000000000001
export approved="ghcr.io/josechocce/asistenciaqr@$digest"

cat >/tmp/fake-bin/docker <<'MOCK'
#!/bin/bash
set -eu
case "$1" in
    compose)
        if [[ " $* " == *' ps -q '* ]]; then printf '%s\n' "${@: -1}"; exit; fi
        [[ " $* " == *' up '* && " $* " == *' web gate-worker '* ]]
        printf '%s\n' "$ASISTENCIAQR_IMAGE" | tee /tmp/running >>/tmp/rollouts
        ;;
    inspect) printf '%s true\n' "$(cat /tmp/running)" ;;
    logs) printf '%s\n' '{"worker":"gate-closure"}' ;;
    --config) touch /tmp/pulled; printf 'Digest: %s\n' "$digest" ;;
    image) echo linux/arm64 ;;
    run)
        if [[ "$scenario" == migration && " $* " == *" $approved "* ]]; then
            echo 'def changed.sql'
        else
            echo 'abc fixed.sql'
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

update=$(dirname "$0")/update.sh
bash -n "$update"
printf 'ASISTENCIAQR_IMAGE=ghcr.io/josechocce/asistenciaqr:staging\n' >/etc/asistenciaqr/staging.env
if bash "$update"; then exit 1; fi
[[ ! -e /tmp/pulled && ! -e /tmp/rollouts ]]
grep -Fx 'ASISTENCIAQR_IMAGE=ghcr.io/josechocce/asistenciaqr:staging' /etc/asistenciaqr/staging.env >/dev/null
echo CD_TEST_PASSED=mutable_reference
for scenario in success migration failure; do
    export scenario
    printf 'ASISTENCIAQR_IMAGE=%s\nAPP_URL=https://staging.invalid\n' "$old" >/etc/asistenciaqr/staging.env
    chmod 600 /etc/asistenciaqr/staging.env
    printf '%s\n' "$old" > /tmp/running
    : > /tmp/rollouts
    if bash "$update"; then
        [[ "$scenario" == success ]]
        grep -Fx "ASISTENCIAQR_IMAGE=$approved" /etc/asistenciaqr/staging.env
        [[ $(cat /tmp/running) == "$approved" && $(cat /tmp/rollouts) == "$approved" ]]
    else
        [[ "$scenario" != success ]]
        grep -Fx "ASISTENCIAQR_IMAGE=$old" /etc/asistenciaqr/staging.env
        [[ $(cat /tmp/running) == "$old" ]]
        if [[ "$scenario" == migration ]]; then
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
