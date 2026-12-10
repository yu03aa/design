# T006 — 描画品質の仕上げ（エンジニア部署）

あなたは **エンジニア部署**（Codex）です。T005 の続きとして、同じ worktree で作業します。制約は従来どおり（`design/`・`brief/`・`AGENTS.md`・`orchestration/` は編集禁止、git 操作と常駐プロセスは禁止、`engineering/LOG.md` に記録する）。

## 統括の実地検証結果（macOS Chrome・実 GPU）

- 証跡: `/Users/yu24/orca/design/orchestration/artifacts/screens/T005A-*.png`、`/Users/yu24/orca/design/orchestration/artifacts/gif/*.gif`
- **合格した項目**
  - A1: `ready` が数秒で `true` になる。
  - GIF 書き出し（640×800 / 45 フレーム / 3000ms / NETSCAPE2.0 で無限ループ / 2.2 秒）。継ぎ目の差 1.64 は、フレーム間差の平均 1.14・最大 1.70 と同等で、継ぎ目のないループを確認した。
  - 補助表示が含まれないことも確認した。
- 統括の検証ツールは `node orchestration/bin/qa-gif.mjs <template> <view> <width>`。あなたは実行できないが、`window.__strata` の API 契約（`loadTemplate` / `setView` / `exportGIF` / `getState().ready`）を壊さないこと。

## 修正項目

### 1. ガラスの透明度（2D View、明るい地）【P0】

- 現状（T005A-02）: 屈折はするが、磨りガラスのように乳白色で、背後のグリッド線が読めない。
- 目標（`brief/refs/06`）: 透明で、背後のグリッド・ストライプ・文字がシャープに屈折して見える。縁に明るいフレネル、わずかな色収差の縁取りを付ける。
- 調整の目安:
  - `roughness` 0.0〜0.03、`anisotropicBlur` ≤ 0.1
  - `samples` ≥ 6、`resolution` はファインダー表示解像度に合わせる
  - `chromaticAberration` 0.04〜0.08、`distortion` は控えめ
  - `thickness` はオブジェクトの寸法に比例させる
- `design/spec/DESIGN_SPEC.md` §10 の素材値があれば、そちらを優先する。

### 2. 暗い背景でのガラス（Explode / Orbit、黒地テンプレート）【P0】

- 現状（T005A-01）: 背後が暗いワークスペースや黒地だと、ガラスが黒い塊になる。
- 目標（`brief/refs/02`）: 黒地でも、明るい縁取りと内部反射で形が読める。
- 方針:
  - 細長い Lightformer の面光源を強めにし、`envMapIntensity` を 1.5〜2.5 にする。
  - backside の厚みでエッジを出す。
  - ごく薄い attenuation の色を付ける。
  - 書き出し経路でも同じ見た目にする。

### 3. Explode のフレーミング【P0】

- 現状: 分解スタックが枠幅の約 45〜50%（GIF `explode-explode-640.gif`、T005A-01）。
- 目標: 枠の 75〜85% を占める。モーションの包絡で縮めすぎないこと。

### 4. 画像レリーフの破綻【P1】

- 現状（ガラス文字テンプレートの「Monochrome / depth specimen」、T005A-03）: ギザギザの灰色の塊になり、輪郭が階段状に崩れ、三角形が伸びている。
- 対応:
  - 分割数を上げる。
  - 深度をぼかして平滑化する。
  - 輪郭はアルファで切り抜くかフェザーをかける。
  - 深度の不連続部で伸びる三角形を除去する（または変位の勾配を抑える）。
  - T005 でこのテンプレートを作り直していて、該当レイヤーがなければ、レリーフ機能そのものの品質として同じ修正を行う。

### 5. `engineering/qa-browser.mjs` の不具合【P1】

- `page.request.get("/favicon.svg")` が `Invalid URL` で落ちる。絶対 URL にする。
- HMR による再読込（Execution context destroyed）に耐えるよう、リトライを入れる。

## 完了条件

- `npm run build` / `npm run typecheck` / `npm test` が通る。
- 日本語で、各項目の対応と、統括に実画面で確認してほしい点を返答する。
