#!/usr/bin/env bash
# usage: orchestration/bin/ws.sh <KEY>
# Creates the issue worktree (branch feat/<n>-<slug> from dept/engineering) under
# /Users/yu24/orca/workspaces/design and clones node_modules from the engineering worktree.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
KEY="${1:?issue key required}"
I="node $ROOT/orchestration/bin/issues.mjs"
BRANCH="$($I get "$KEY" branch)"
WT="$($I get "$KEY" worktree)"

if [ -d "$WT" ]; then
  echo "[ws] exists: $WT"
else
  mkdir -p "$(dirname "$WT")"
  git -C "$ROOT" worktree add -q -b "$BRANCH" "$WT" dept/engineering
  cp -cR "$ROOT/.worktrees/engineering/node_modules" "$WT/node_modules"
  echo "[ws] created $WT ($BRANCH)"
fi
