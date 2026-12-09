# BOARD

状態: `todo` → `dispatched` → `done` → `merged`

運用: **パイプライン方式**。前工程の全体完了を待たず、完成した成果物から次工程へ流す。

| ID | 部署 | 担当 | 内容 | 依存 | 状態 |
|---|---|---|---|---|---|
| T001 | デザイン | Sonnet #1 | デザイン仕様 v1（トークン / 仕様書 / SVG モックアップ / 受入チェックリスト） | — | dispatched |
| T002 | エンジニア | Codex | コアエンジンと機能ベースライン（3D シーン / レイヤー / Explode / 編集 / ループ / GIF） | — | done（bfe84b4） |
| T003 | デザイン | Sonnet #2 | ベースライン実装の先行添削 R00（スクリーンショット基準） | T002 | dispatched |
| T004 | エンジニア | Codex | 動作確認での不具合修正（ガラス透過 / 枠レイアウト / Explode / QA 用 API） | T002 | dispatched |
| T004b | エンジニア | Codex | R00 の反映（T004 に間に合わなかった分） | T003, T004 | todo |
| T005 | エンジニア | Codex | デザイン仕様 v1 の UI・テンプレートへの適用 | T001, T004 | todo |
| T006 | デザイン | Sonnet | 仕様適用後の添削 R01 | T005 | todo |
| T007 | エンジニア | Codex | R01 の添削反映 | T006 | todo |
| T008 | 統括 | Cursor Agent | 検証（build / GIF 書き出し / 目視）と `main` への統合 | T007 | todo |
