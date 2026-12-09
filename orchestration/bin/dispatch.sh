#!/usr/bin/env bash
# usage: orchestration/bin/dispatch.sh <design|engineering> <T###>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEPT="${1:?dept required}"
TICKET="${2:?ticket id required}"
TICKET_FILE="$(ls "$ROOT/orchestration/tickets/${TICKET}"-*.md 2>/dev/null | head -1)"
[ -f "$TICKET_FILE" ] || { echo "ticket not found: $TICKET" >&2; exit 1; }

LOG_DIR="$ROOT/orchestration/logs"
mkdir -p "$LOG_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
LOG="$LOG_DIR/${TICKET}-${DEPT}-${STAMP}.log"
LAST="$LOG_DIR/${TICKET}-${DEPT}-${STAMP}.last.md"

case "$DEPT" in
  engineering)
    WT="$ROOT/.worktrees/engineering"
    echo "[dispatch] $TICKET -> engineering (codex) @ $WT" | tee "$LOG"
    codex exec -C "$WT" \
      --sandbox workspace-write \
      -c sandbox_workspace_write.network_access=true \
      --add-dir "$HOME/.npm" \
      -o "$LAST" \
      - < "$TICKET_FILE" 2>&1 | tee -a "$LOG"
    ;;
  design)
    WT="$ROOT/.worktrees/design"
    if claude -p "ping" --model sonnet --output-format json 2>/dev/null | grep -q '"is_error":true'; then
      echo "claude CLI is not logged in; dispatch design tickets via the Cursor Sonnet subagent." >&2
      exit 2
    fi
    echo "[dispatch] $TICKET -> design (claude sonnet) @ $WT" | tee "$LOG"
    (cd "$WT" && claude -p --model sonnet --permission-mode acceptEdits \
      --add-dir "$ROOT/orchestration" < "$TICKET_FILE") 2>&1 | tee -a "$LOG" | tee "$LAST"
    ;;
  *)
    echo "unknown dept: $DEPT" >&2; exit 1 ;;
esac

echo "[dispatch] finished $TICKET ($DEPT). last message: $LAST" | tee -a "$LOG"
