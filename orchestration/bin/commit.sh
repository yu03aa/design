#!/usr/bin/env bash
# usage: orchestration/bin/commit.sh <design|planning|engineering|/abs/path/to/issue-worktree> "<message>"
#   An absolute path is treated as an engineering issue worktree.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TARGET="${1:?dept or worktree path required}"
MSG="${2:?message required}"
case "$TARGET" in
  /*) WT="$TARGET"; DEPT=engineering ;;
  *)  WT="$ROOT/.worktrees/$TARGET"; DEPT="$TARGET" ;;
esac
cd "$WT"

git add -A
CHANGED="$(git diff --cached --name-only)"
[ -n "$CHANGED" ] || { echo "[commit] nothing to commit in $WT"; exit 0; }

VIOLATIONS=""
while IFS= read -r f; do
  case "$DEPT" in
    design)
      case "$f" in design/*) ;; *) VIOLATIONS+="$f"$'\n' ;; esac ;;
    planning)
      case "$f" in plans/*) ;; *) VIOLATIONS+="$f"$'\n' ;; esac ;;
    engineering)
      case "$f" in design/*|brief/*|plans/*|AGENTS.md|orchestration/*) VIOLATIONS+="$f"$'\n' ;; esac ;;
    *) echo "unknown dept: $DEPT" >&2; exit 1 ;;
  esac
done <<< "$CHANGED"

if [ -n "$VIOLATIONS" ]; then
  git reset -q
  echo "[commit] ownership violation in $DEPT ($WT):" >&2
  printf '%s' "$VIOLATIONS" >&2
  exit 1
fi

git commit -q -m "$MSG"
echo "[commit] $DEPT ($(git branch --show-current)): $(git log --oneline -1)"
