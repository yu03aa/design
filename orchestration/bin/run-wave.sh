#!/usr/bin/env bash
# usage: orchestration/bin/run-wave.sh [-j N] <KEY>...
# Dispatches issues to codex in parallel (default 4 at a time) and waits for all.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
JOBS=4
if [ "${1:-}" = "-j" ]; then JOBS="$2"; shift 2; fi
[ $# -gt 0 ] || { echo "no keys" >&2; exit 1; }
for k in "$@"; do "$ROOT/orchestration/bin/ws.sh" "$k"; done
printf '%s\n' "$@" | xargs -P "$JOBS" -I{} "$ROOT/orchestration/bin/dispatch-issue.sh" {}
for k in "$@"; do echo "$k: $(node "$ROOT/orchestration/bin/issues.mjs" get "$k" status)"; done
