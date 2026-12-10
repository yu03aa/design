#!/usr/bin/env bash
# usage: orchestration/bin/sync.sh <flow> [branch]
#   flows: design-to-main | planning-to-main | engineering-to-main
#          main-to-engineering | main-to-design | main-to-planning
#          issue-to-engineering <feat/branch>   (merge an issue branch into dept/engineering)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
FLOW="${1:?flow required}"

merge_into() {
  local dir="$1" from="$2"
  git -C "$dir" merge --no-ff --no-edit "$from"
  echo "[sync] $from -> $(git -C "$dir" branch --show-current): $(git -C "$dir" log --oneline -1)"
}

case "$FLOW" in
  design-to-main)       merge_into "$ROOT" dept/design ;;
  planning-to-main)     merge_into "$ROOT" dept/planning ;;
  engineering-to-main)  merge_into "$ROOT" dept/engineering ;;
  main-to-engineering)  merge_into "$ROOT/.worktrees/engineering" main ;;
  main-to-design)       merge_into "$ROOT/.worktrees/design" main ;;
  main-to-planning)     merge_into "$ROOT/.worktrees/planning" main ;;
  issue-to-engineering) merge_into "$ROOT/.worktrees/engineering" "${2:?issue branch required}" ;;
  *) echo "unknown flow: $FLOW" >&2; exit 1 ;;
esac
