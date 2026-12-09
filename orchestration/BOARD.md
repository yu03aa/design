# BOARD

状態: `todo` → `dispatched` → `done` → `merged`

| ID | 部署 | 担当 | 内容 | 依存 | 状態 |
|---|---|---|---|---|---|
| T001 | デザイン | Sonnet | デザイン仕様 v1（トークン / 仕様書 / SVG モックアップ / 受入チェックリスト） | — | dispatched |
| T002 | エンジニア | Codex | コアエンジンと機能ベースライン（3D シーン / レイヤー / Explode / 編集 / ループ / GIF） | — | dispatched |
| T003 | エンジニア | Codex | デザイン仕様 v1 の UI・テンプレートへの適用 | T001, T002 | todo |
| T004 | デザイン | Sonnet | 実装スクリーンショットの添削 R01 | T003 | todo |
| T005 | エンジニア | Codex | R01 の添削反映 | T004 | todo |
| T006 | 統括 | Cursor Agent | 検証（build / GIF 書き出し / 目視）と `main` への統合 | T005 | todo |
