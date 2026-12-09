#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

echo "== worktrees"
git -C "$ROOT" worktree list
for wt in "$ROOT" "$ROOT/.worktrees/design" "$ROOT/.worktrees/engineering"; do
  echo
  echo "== $(git -C "$wt" branch --show-current) ($wt)"
  git -C "$wt" log --oneline -3
  git -C "$wt" status --short | head -20
done
echo
echo "== board"
sed -n '/^| ID/,$p' "$ROOT/orchestration/BOARD.md"
