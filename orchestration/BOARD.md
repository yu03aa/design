# BOARD

状態: `todo` → `dispatched` → `implemented` → `merged`（失敗時は `failed`、統合衝突時は `conflict`）

運用: **パイプライン方式**。前工程の全体完了を待たず、完成した成果物から次工程へ流す。v2 以降は **GitHub issue 駆動**とし、issue ごとの状態の正本は `orchestration/issues-map.json` に置く。

## v2: Flow ツール群の内包（GitHub issue 駆動）

| issue | 部署 | 担当 | 内容 | 依存 | 状態 |
|---|---|---|---|---|---|
| [#1](https://github.com/yu03aa/design/issues/1) T010 | プラン | Claude Opus | v2 全体設計と issue 分解（`plans/`） | BRIEF v2 | dispatched |
| [#2](https://github.com/yu03aa/design/issues/2) T011 | デザイン | Claude Sonnet | UI v2: Flow 準拠の全面改修デザイン（`design/v2/`） | BRIEF v2 | dispatched |
| （#1 の完了後に起票） | エンジニア | Codex | `plans/issues.json` の各 issue を、1 issue = 1 worktree で wave ごとに並列実装 | #1、UI は #2 | todo |

旧 T006〜T009（描画品質、R01 添削、R01 反映、最終統合）は v2 の issue に統合する。

## v1（完了）

| ID | 部署 | 担当 | 内容 | 状態 |
|---|---|---|---|---|
| T001 | デザイン | Sonnet #1 | デザイン仕様 v1（Plate） | merged（2305a93） |
| T002 | エンジニア | Codex | コアエンジンと機能ベースライン | merged |
| T003 | デザイン | Sonnet #2 | 先行添削 R00 | merged（2305a93） |
| T004 | エンジニア | Codex | 動作確認での不具合修正と R00 の反映 | merged（90160fb） |
| T005 | エンジニア | Codex | 実 GPU で残った P0、デザイン v1 の適用、README | merged（ed73cb9 / main 55524cc） |
| T006〜T009 | — | — | v2 に統合 | superseded |

## 統括 QA の記録

| 日時 | 対象 | 結果 |
|---|---|---|
| 12/10 04:10 | T005-A（実 GPU） | `ready` は解消。GIF は 640×800・45 フレーム・3000ms・無限ループ・継ぎ目の差 1.64（フレーム間平均 1.14）で合格。ガラスは 2D で乳白色、暗所で黒、Explode は枠の約 50% → T006 へ。 |
| 12/10 23:50 | T005 統合後 | Plate v1 が UI に適用済み。テンプレートピッカー、Explode エディタ、2D のキャリブレーションのガラスに透明感が出ていることを確認（`artifacts/screens/v1-current-*`）。 |
