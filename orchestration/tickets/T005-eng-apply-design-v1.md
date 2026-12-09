# T005 — 実 GPU で残った P0 の修正と、デザイン仕様 v1 の適用（エンジニア部署）

あなたは **エンジニア部署**（Codex）です。T004 の続きとして、同じ worktree で作業します。

## 作業場所と制約（従来どおり）

- worktree: `/Users/yu24/orca/design/.worktrees/engineering`。`design/` は main から同期済みで、ここから読める。
- `design/`・`brief/`・`AGENTS.md`・`orchestration/` は編集禁止。git の commit / merge はしない。常駐プロセスは起動しない（dev サーバーは統括が起動済み）。
- 検証は `npm run build` / `npm run typecheck` / `npm test` で行う。記録は `engineering/LOG.md` に追記する。
- **パイプライン運用**: パート A を終えたら、`engineering/LOG.md` に `T005-A DONE` の行を書く（統括がそれを見て、実ブラウザでの検証を並行して始める）。そのあとパート B に進む。

## パート A — 統括が実 GPU（macOS Chrome）で確認した P0

証跡は `/Users/yu24/orca/design/orchestration/artifacts/screens/T004-*.png`。

### A1. フォント読み込みエラーで `ready()` が永久に通らない

- 現象:
  - `window.__strata.loadTemplate('calibration')` が `Error: 同梱フォントを読み込めません` で失敗する。
  - `qa-browser.mjs` は `waitForFunction(getState().ready)` で 180 秒タイムアウトした。
  - 直接 `document.fonts.load('900 24px "Noto Sans JP"', '創造')` を実行すると成功する。
- 推定原因: `LayerView.tsx` の `document.fonts.load(\`${fontWeight} 24px "${fontFamily}"\`)` で、`fontFamily` が CSS のフォントスタック（引用符入り・カンマ区切り）のとき、不正なフォント指定になって reject される。加えて `errors` に残ったエラーが消えない。
- 対応:
  - スタックの先頭ファミリーを正しく引用して `load` する。
  - 失敗しても描画は続行する（警告扱いにし、`ready` を塞がない）。
  - テンプレートの切り替え時に `errors` / `pending` を掃除する。
  - `getState().ready` が起動後数秒で `true` になること。

### A2. ガラスが実 GPU でまだ黒い（最重要）

- 現象: T004-04（KŌHA の球）、T004-05（Calibration のトーラス・球・プリズム）。ガラスが黒い塊で、背後の版が透けない。
- 要件: 参考画像 06 / 02 のように、透明で縁が明るく、背後の版の図柄が屈折して見えること（`design/spec/DESIGN_SPEC.md` §10、R00 #1〜#3）。
- 方針:
  - 自前の共有バッファで直らない場合は、drei の `MeshTransmissionMaterial`（シーン全体を自前の FBO に描くので、transparent な平面も屈折対象に入る）へ切り替えて構わない。
  - 書き出しの経路（書き出しカメラ・レンダーターゲット）でも同じ見た目を保つこと。
- 自分で GPU 画面を確認できないため、次の 2 つを用意する。
  - 透過バッファの中身を確認するデバッグ表示: `window.__strata.debugTransmission(true)` で、バッファを画面隅に表示する。
  - バッファが黒・空のまま描画していないかの検出: 開発時に警告を出す。

### A3. Explode で作品が枠に対して小さすぎる

- 分解したスタックがファインダー枠の約 40% にしか収まっていない。§3.7 のカメラ値に従い、枠の 75〜85% を占めるように自動フィットを調整する。

### A4. ガラス文字テンプレートで文字が欠ける

- T004-01 で「GLASS」の文字が欠け、途中で切れている。スライスとクリッピングを確認する。

## パート B — デザイン仕様 v1（Plate）の適用

- 正本は `design/README.md`、`design/spec/DESIGN_SPEC.md`（特に §12 の引き継ぎ、§12.1 の実装順）、`design/tokens/tokens.css` / `tokens.json`、`design/spec/icons.svg`、`design/mockups/*.svg`。
- 受け入れ基準は `design/spec/ACCEPTANCE.md`（全 153 項目のうち P0 35 項目は必須、P1 は可能な限り満たす）。
- トークンは **`design/tokens/tokens.css` を直接 import する**（コピーしない。正本を 1 つに保つ）。既存の `src/styles/tokens.css` は廃止するか、エイリアスだけを残す。
- ビューポートの定数（グリッド・枠・ギズモの色や寸法）は `tokens.json` の `viewport` セクションから読む。
- アイコンは `design/spec/icons.svg` のスプライト（`<symbol id="icon-{name}">`）を使う。
- 反映すべき主な要素:
  - レイアウト: TopBar 48 / Layers 272 / Inspector 304 / Timeline 168（§2・§6）
  - コンポーネント: NumberField のドラッグスクラブ、Segmented、Stepper ほか全状態（§4）
  - Timeline: レイヤーごとのモーションのレーンと曲線、ループ区間、カメラ・Depth のレーン（§6.4、モックアップ 01 / 02）
  - Inspector: Material のスウォッチと各パラメータ、Motion のプリセット・Amp・Cycles・Phase・Axis と曲線プレビュー（§6.3）
  - ViewControl と枠: ファインダー枠のコーナーマーク・寸法ラベル・アスペクト表示、Zoom チップ、軸トライアド（§3）
  - 画面と状態: テンプレートピッカー・Export ダイアログ・空状態・ロック・読込中（§7）
  - ショートカットと `?` オーバーレイ（§8）
  - 言語方針: UI 文言は英語に統一する（§1.6）
  - テンプレート 3 種: §10 のアートディレクション（配色・文言・レイヤー一覧・Depth・素材・モーション・カメラ・ループ尺）どおりに作り直す
- 仕様と実装の制約が衝突した場合は `engineering/QUESTIONS.md` に記録し、仕様に最も近い代替案を採る。

## パート C — リポジトリの README

- ルートに `README.md` を作る（GitHub での入口）。内容:
  - プロダクト概要（1 段落）
  - 主な機能
  - `npm install` / `npm run dev` / `npm run build` / `npm test`
  - 部署体制とオーケストレーション（`AGENTS.md`・`orchestration/README.md` へのリンク）
  - ディレクトリ構成
- スクリーンショットのパスは `orchestration/artifacts/screens/` を参照してよい。

## 完了条件

- `npm run build` / `npm run typecheck` / `npm test` が通る。
- `engineering/qa-browser.mjs` を A1 修正後も動く状態に保つ。統括が `STRATA_PLAYWRIGHT=/opt/homebrew/lib/node_modules/playwright/index.mjs node engineering/qa-browser.mjs` で実行する。
- 日本語で次をまとめて返答する。
  - パート A / B / C の結果
  - ACCEPTANCE の P0 の達成状況（番号ごとに満たした・未達）
  - 統括に実画面で確認してほしい点
