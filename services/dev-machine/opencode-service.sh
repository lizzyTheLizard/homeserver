#!/bin/sh
# Runs the opencode background service in the foreground, so that supervisord can supervise it
set -e

if [ -z "${OPENCODE_PASSWORD:-}" ]; then
    echo "[✘] ERROR: OPENCODE_PASSWORD is not set, opencode is not started." >&2
    exit 1
fi

opencode service set hostname "${OPENCODE_HOSTNAME:-0.0.0.0}"
opencode service set port "${OPENCODE_PORT:-4096}"
opencode service set -- password "$OPENCODE_PASSWORD"
# The service and the shells it opens do not need the password in their environment
unset OPENCODE_PASSWORD

trap 'opencode service stop; exit 0' TERM INT
opencode service start

while opencode service status | grep -q '^http'; do
    # Sleeping in the background lets the trap run immediately
    sleep 5 &
    wait $!
done
echo "[✘] opencode service is not running anymore." >&2
exit 1
