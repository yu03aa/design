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

## v2: issue 駆動の実行（1 issue = 1 ブランチ = 1 worktree）

| 手順 | コマンド | 内容 |
|---|---|---|
| 起票 | `node orchestration/bin/issues.mjs create` | `plans/issues.json` から GitHub issue を作成し、`orchestration/issues-map.json` に key・番号・ブランチ・worktree を記録する（何度実行しても重複しない） |
| 着手可能の抽出 | `node orchestration/bin/issues.mjs ready [wave]` | 依存がすべて merged の todo issue を列挙する |
| ワークスペース作成 | `orchestration/bin/ws.sh <KEY>` | `/Users/yu24/orca/workspaces/design/<番号>-<slug>` に `dept/engineering` から `feat/<番号>-<slug>` を切る（node_modules は APFS クローン） |
| 実装 | `orchestration/bin/run-wave.sh [-j N] <KEY>...` | `dispatch-issue.sh` で Codex を並列に起動する（既定 4 並列） |
| 統合 | `orchestration/bin/land.sh <KEY>` | 所有権チェック付きのコミット、typecheck / test / build、push、PR、`dept/engineering` への統合と push、issue のクローズ、worktree の削除 |

## 担当エージェント

| 部署 | エージェント | 起動方法 |
|---|---|---|
| プラン | Claude Opus | Cursor の Claude サブエージェント（出力は `plans/`） |
| デザイン | Claude Sonnet | Cursor の Sonnet サブエージェント（`claude` CLI にログイン済みなら `dispatch.sh design`） |
| エンジニア | Codex | v1: `dispatch.sh engineering`、v2: `dispatch-issue.sh` / `run-wave.sh`（`codex exec`、workspace-write サンドボックス） |

## チケットのライフサイクル

`todo` → `dispatched` → `done`（成果物を確認済み）→ `merged`（`main` に統合済み）

差し戻しは、新しいチケットとして起票する（例: レビュー R01 → 修正チケット）。
