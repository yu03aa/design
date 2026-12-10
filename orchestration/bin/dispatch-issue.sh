#!/usr/bin/env bash
# usage: orchestration/bin/dispatch-issue.sh <KEY>
# Runs codex (engineering dept) on one GitHub issue inside its own worktree.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
KEY="${1:?issue key required}"
I="node $ROOT/orchestration/bin/issues.mjs"
"$ROOT/orchestration/bin/ws.sh" "$KEY"

NUM="$($I get "$KEY" number)"
WT="$($I get "$KEY" worktree)"
BRANCH="$($I get "$KEY" branch)"
LOG_DIR="$ROOT/orchestration/logs"; mkdir -p "$LOG_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
LOG="$LOG_DIR/${KEY}-${STAMP}.log"; LAST="$LOG_DIR/${KEY}-${STAMP}.last.md"
PROMPT="$(mktemp)"

cat > "$PROMPT" <<EOF
あなたは STRATA のエンジニア部署（Codex）です。GitHub issue #${NUM}（key: ${KEY}）を実装してください。

## 作業環境
- 作業ディレクトリ: ${WT}（ブランチ ${BRANCH}。このディレクトリ以外は変更しない）
- node_modules は導入済み。依存追加が issue に明記されている場合のみ npm install してよい。
- ブラウザは起動できない。実 GPU の目視 QA は統括が行う。

## 必読
- AGENTS.md（組織ルール）
- plans/PLAN-v2.md（全体設計。型・API・ディレクトリ構成はこれに従う）
- design/v2/（UI v2 仕様。存在する場合、UI はこれに従う。v1 の design/spec は旧仕様）
- 既存コード src/ と engineering/QUESTIONS.md

## ルール
- issue の「所有パス」とそのテストだけを変更する。design/、brief/、plans/、orchestration/、AGENTS.md は変更禁止。
- 共有ファイル（package.json、src/main.tsx、共通型など）は、issue が所有パスとして明示している場合のみ変更する。
- 並列ブランチと衝突させないため、engineering/LOG.md には追記しない。代わりに報告を engineering/issues/${KEY}.md に書く（実装内容、設計判断、仕様からの逸脱、統括向けの QA 手順、残課題）。
- 完了前に必ず npm run typecheck、npm test、npm run build を通す。失敗したまま終わらない。
- git commit や push はしない（統括が所有権チェック付きでコミットする）。
- 最後の返答は日本語で、変更ファイル一覧、検証結果、QA 手順、残課題をまとめる。

## Issue #${NUM}
$($I get "$KEY" body)
EOF

$I set "$KEY" status dispatched
echo "[dispatch-issue] $KEY (#$NUM) -> codex @ $WT" | tee "$LOG"
if codex exec -C "$WT" --sandbox workspace-write \
    -c sandbox_workspace_write.network_access=true \
    --add-dir "$HOME/.npm" -o "$LAST" - < "$PROMPT" >> "$LOG" 2>&1; then
  $I set "$KEY" status implemented
  echo "[dispatch-issue] done $KEY. last: $LAST" | tee -a "$LOG"
else
  $I set "$KEY" status failed
  echo "[dispatch-issue] FAILED $KEY. log: $LOG" | tee -a "$LOG"
fi
rm -f "$PROMPT"
