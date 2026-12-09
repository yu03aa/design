# BOARD

状態: `todo` → `dispatched` → `done` → `merged`

運用: **パイプライン方式**。前工程の全体完了を待たず、完成した成果物から次工程へ流す。

| ID | 部署 | 担当 | 内容 | 依存 | 状態 |
|---|---|---|---|---|---|
| T001 | デザイン | Sonnet #1 | デザイン仕様 v1（トークン / 仕様書 / SVG モックアップ / 受入チェックリスト） | — | merged（2305a93） |
| T002 | エンジニア | Codex | コアエンジンと機能ベースライン（3D シーン / レイヤー / Explode / 編集 / ループ / GIF） | — | done（bfe84b4） |
| T003 | デザイン | Sonnet #2 | ベースライン実装の先行添削 R00（スクリーンショット基準） | T002 | merged（2305a93） |
| T004 | エンジニア | Codex | 動作確認での不具合修正（ガラス透過 / 枠レイアウト / Explode / QA 用 API）と R00 反映 | T002, T003 | merged（90160fb） |
| T004b | エンジニア | Codex | R00 の反映 | — | cancelled（T004 で反映済み） |
| T005 | エンジニア | Codex | 実 GPU で残った P0（フォント / ガラス / Explode フィット / 文字欠け）＋ デザイン仕様 v1 の適用 ＋ README | T001, T004 | dispatched |
| T006 | デザイン | Sonnet | 仕様適用後の添削 R01 | T005 | todo |
| T007 | エンジニア | Codex | R01 の添削反映 | T006 | todo |
| T008 | 統括 | Cursor Agent | 検証（build / GIF 書き出し / 目視）と `main` への統合 | T007 | todo |
