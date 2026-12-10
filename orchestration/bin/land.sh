#!/usr/bin/env bash
# usage: orchestration/bin/land.sh <KEY> [--keep]
# Commit (ownership-checked) -> verify -> push branch -> PR -> merge into dept/engineering -> push -> close issue.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
KEY="${1:?issue key required}"; KEEP="${2:-}"
REPO="yu03aa/design"
I="node $ROOT/orchestration/bin/issues.mjs"
NUM="$($I get "$KEY" number)"; WT="$($I get "$KEY" worktree)"; BRANCH="$($I get "$KEY" branch)"
ENG="$ROOT/.worktrees/engineering"
TITLE="$(gh issue view "$NUM" -R "$REPO" --json title -q .title)"

"$ROOT/orchestration/bin/commit.sh" "$WT" "feat(#$NUM): $TITLE"
(cd "$WT" && npm run -s typecheck && npm test --silent -- --reporter=dot >/dev/null && npm run -s build >/dev/null) \
  || { echo "[land] verification failed in $WT" >&2; exit 1; }

git -C "$WT" push -q -u origin "$BRANCH"
REPORT="$WT/engineering/issues/$KEY.md"
PR_BODY="Refs #$NUM"$'\n\n'"$( [ -f "$REPORT" ] && cat "$REPORT" || echo '(no report)')"
gh pr create -R "$REPO" --base dept/engineering --head "$BRANCH" --title "$TITLE (#$NUM)" --body "$PR_BODY" >/dev/null 2>&1 || true

if ! git -C "$ENG" merge --no-ff --no-edit "$BRANCH"; then
  git -C "$ENG" merge --abort
  $I set "$KEY" status conflict
  echo "[land] merge conflict: $BRANCH -> dept/engineering" >&2; exit 2
fi
(cd "$ENG" && npm run -s typecheck) || { echo "[land] typecheck failed after merge (dept/engineering)" >&2; exit 3; }
git -C "$ENG" push -q origin dept/engineering
SHA="$(git -C "$ENG" rev-parse --short HEAD)"
gh issue close "$NUM" -R "$REPO" --comment "dept/engineering に統合しました（$SHA）。" >/dev/null
$I set "$KEY" status merged
$I set "$KEY" merged_sha "$SHA"
if [ "$KEEP" != "--keep" ]; then
  git -C "$ROOT" worktree remove --force "$WT"
fi
echo "[land] $KEY (#$NUM) merged as $SHA"
