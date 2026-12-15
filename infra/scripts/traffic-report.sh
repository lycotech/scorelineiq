#!/usr/bin/env bash
# Summarise recent traffic from Caddy's access log.
#
#   bash infra/scripts/traffic-report.sh        # last 24 hours
#   bash infra/scripts/traffic-report.sh 72h    # any `docker logs --since` value
#
# Read-only. Run on the VPS. The access log only exists from the deploy that
# introduced it onwards, and Docker keeps at most ~150 MB of it (see
# infra/docker-compose.prod.yml), so older traffic ages out.
set -euo pipefail

SINCE="${1:-24h}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

docker logs --since "$SINCE" scorelineiq-caddy-1 2>&1 | python3 "$HERE/traffic_report.py"
