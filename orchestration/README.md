# Orchestration

すべての作業（デザイン作成・実装・添削・統合）はチケット経由で統括が各部署に振り分ける。チケットを経由しない作業は行わない。

## 仕組み

| 要素 | 場所 | 役割 |
|---|---|---|
| ボード | `orchestration/BOARD.md` | 全チケットの状態・依存・担当 |
| チケット | `orchestration/tickets/T{nnn}-*.md` | 部署へ渡す指示書（そのままエージェントのプロンプトになる） |
| 実行 | `orchestration/bin/dispatch.sh <dept> <ticket>` | 部署の worktree で担当エージェントを起動し、ログを残す |
| コミット | `orchestration/bin/commit.sh <dept> "<msg>"` | 所有範囲チェック（越境があれば拒否）をしてから部署ブランチにコミット |
| 同期 | `orchestration/bin/sync.sh <flow>` | `design-to-main` / `engineering-to-main` / `main-to-engineering` / `main-to-design` |
| 状況 | `orchestration/bin/status.sh` | worktree・ブランチ・未コミット変更・ボードを一覧表示 |
| 成果物 | `orchestration/artifacts/` | レビュー用スクリーンショット、GIF の検証結果など |
| ログ | `orchestration/logs/`（git 管理外） | エージェントの実行ログ |

## 担当エージェント

| 部署 | エージェント | 起動方法 |
|---|---|---|
| デザイン | Claude Sonnet | Cursor の Sonnet サブエージェント（`claude` CLI にログイン済みなら `dispatch.sh design`） |
| エンジニア | Codex | `dispatch.sh engineering`（`codex exec`、workspace-write サンドボックス） |

## チケットのライフサイクル

`todo` → `dispatched` → `done`（成果物を確認済み）→ `merged`（`main` に統合済み）

差し戻しは、新しいチケットとして起票する（例: レビュー R01 → 修正チケット）。
