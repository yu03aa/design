#!/usr/bin/env bash
# usage: orchestration/bin/commit.sh <design|engineering> "<message>"
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEPT="${1:?dept required}"
MSG="${2:?message required}"
WT="$ROOT/.worktrees/$DEPT"
cd "$WT"

git add -A
CHANGED="$(git diff --cached --name-only)"
[ -n "$CHANGED" ] || { echo "[commit] nothing to commit in $DEPT"; exit 0; }

VIOLATIONS=""
while IFS= read -r f; do
  case "$DEPT" in
    design)
      case "$f" in design/*) ;; *) VIOLATIONS+="$f"$'\n' ;; esac ;;
    engineering)
      case "$f" in design/*|brief/*|AGENTS.md|orchestration/*) VIOLATIONS+="$f"$'\n' ;; esac ;;
  esac
done <<< "$CHANGED"

if [ -n "$VIOLATIONS" ]; then
  git reset -q
  echo "[commit] ownership violation in $DEPT:" >&2
  printf '%s' "$VIOLATIONS" >&2
  exit 1
fi

git commit -q -m "$MSG"
echo "[commit] $DEPT: $(git log --oneline -1)"
