#!/usr/bin/env bash
# Summarise recent traffic from Caddy's access log.
#
#   bash infra/scripts/traffic-report.sh        # last 24 hours
#   bash infra/scripts/traffic-report.sh 72h    # also accepts Nm, Nh or Nd, e.g. 30m, 7d
#
# Read-only. Run on the VPS. Caddy writes the access log to a file on the host
# (/var/log/scorelineiq/caddy, see infra/Caddyfile), so history survives
# deploys. Older entries are deleted automatically after about 30 days, and
# the log only exists from the deploy that introduced the file onwards.
set -euo pipefail

SINCE="${1:-24h}"
LOG_DIR="${CADDY_LOG_DIR:-/var/log/scorelineiq/caddy}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ ! "$SINCE" =~ ^([0-9]+)([mhd])$ ]]; then
  echo "Usage: $0 [Nm|Nh|Nd]   e.g. 30m, 24h, 7d" >&2
  exit 2
fi
case "${BASH_REMATCH[2]}" in
  m) UNIT=60 ;;
  h) UNIT=3600 ;;
  d) UNIT=86400 ;;
esac
SECONDS_BACK=$(( BASH_REMATCH[1] * UNIT ))

if ! compgen -G "$LOG_DIR/access*.log*" > /dev/null; then
  echo "No access log found in $LOG_DIR yet." >&2
  exit 1
fi

# `zcat -f` reads plain files as-is and decompresses rolled .gz files.
zcat -f "$LOG_DIR"/access*.log* | python3 "$HERE/traffic_report.py" --since-seconds "$SECONDS_BACK"
