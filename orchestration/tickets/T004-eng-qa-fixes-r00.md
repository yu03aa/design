# T004 — 動作確認での不具合修正と R00 の反映（エンジニア部署）

あなたは **エンジニア部署**（Codex）です。T002 の続きとして、同じ worktree で作業します。

## 作業場所と制約（T002 と同じ）

- worktree: `/Users/yu24/orca/design/.worktrees/engineering`
- `design/`・`brief/`・`AGENTS.md`・`orchestration/` は編集禁止。git の commit / merge はしない。
- `npm run dev` は統括が起動済み（http://localhost:5173、HMR）。常駐プロセスは起動しない。
- 検証は `npm run build` / `npm run typecheck` / `npm test` で行う。
- 記録は `engineering/LOG.md` に追記する。
- UI の見た目（色・タイポ・コンポーネントの装飾、日英の文言統一）は、次の T005 でデザイン仕様 v1 を適用する。**今回は直さなくてよい。**

## 1. 統括の動作確認で見つかった問題

スクリーンショットは `/Users/yu24/orca/design/orchestration/artifacts/screens/T002-wip-*.png`。

### P0-1 ガラスが黒い塊になる（球・トーラス・プリズム・ガラス文字）

- 現状: 透過と屈折が出ず、背後のレイヤーが透けない。
- 推定原因: 2D レイヤーが transparent マテリアルのため、three.js の transmission パス（不透明オブジェクトしか描かない）から外れている。加えて、映り込む環境光が弱い。
- 対応方針:
  - drei の `MeshTransmissionMaterial` に移行する。パラメータは `samples` / `resolution` / `thickness` / `roughness` / `ior` / `chromaticAberration` / `anisotropicBlur` / `distortion` / `backside`。
  - 複数のガラスオブジェクトは、`useFBO` で作った共有バッファを `buffer` で渡し、1 フレーム 1 回の描画に抑える。
  - 別の方法でもよい（2D レイヤーを alphaTest で不透明パスに載せる等）。**最終的に参考画像 06 のように「透明で、縁が明るく、背後の図柄が屈折して見える」状態になること。**
  - Lightformer の環境に、明るい縁を作るための細長い面光源を足す。
- **書き出しの経路でも同じ見た目になること**（書き出し用カメラ・レンダーターゲットで、透過バッファを書き出しカメラから更新する）。PNG 書き出しで確認する。

### P0-2 フローティングコントロールがファインダー枠に重なる

- ファインダー枠の寸法は、フローティングコントロールとツールボタンの領域を避けて算出する。
- 枠はビューポート高さの最大 72% 程度に収め、上下左右に広い余白を残す。フローティングコントロールは枠の下の余白に置く。

### P0-3 Explode の層構造が読み取れない

- 目安:
  - テンプレートの depth の既定値: 90〜140px
  - Explode のカメラ: yaw ≈ −38°、pitch ≈ 14°、FOV ≈ 32°（参考画像 01 の角度）
- Explode 中だけ、各レイヤーの外周を細い補助線（補助表示レイヤー 1 番。書き出しには含めない）で描き、層が読めるようにする。

### P0-4 キャリブレーションチャートで見出しとストライプが衝突している

- 見出しとストライプを重ねないレイアウトに直す。

### P1-1 GIF 書き出しのブラウザでの実地検証と、統括 QA 用のデバッグ API

- 開発時だけ（`import.meta.env.DEV`）`window.__strata` を公開する。統括が Playwright で自動検証に使う。
  - `setView(mode)` / `setPhase(p)` / `loadTemplate(id)`
  - `exportPNG(opts) → Promise<Blob>` / `exportGIF(opts) → Promise<Blob>`
  - `getState()`
- GIF について次を確認する。
  - 先頭と末尾が継ぎ目なくつながる。
  - 補助表示（グリッド・枠・ギズモ・外周線）が含まれない。
  - 構図がファインダー枠の内容と一致する。

### P1-2 起動直後から動いている

- テンプレートは読み込み時に自動再生し、「動的」であることがすぐ伝わるようにする。

### P1-3 favicon の 404

- `public/favicon.svg` を追加する。

### P1-4 ガラス文字（テンプレート c）が読めない

- 参考画像 02 のように、透明なガラスの帯として文字が読める状態にする。
- 背後に屈折して見える図柄（グリッド、文字、手続き生成のグラデーション帯など）を置く。シアンの帯は「文字の一部の帯だけがシアンのガラスになる」表現に寄せる。

## 2. デザイン部署の先行添削 R00

- `design/reviews/R00.md` があれば読み、P0 / P1 をすべて反映する（統括が worktree に同期済み）。
- R00 と上の統括指示が食い違う場合は R00 を優先し、判断を `engineering/QUESTIONS.md` に記録する。
- 反映状況は、指摘番号ごとに `engineering/LOG.md` に書く。

## 完了条件

- `npm run build` / `npm run typecheck` / `npm test` が通る。
- 日本語で次をまとめて返答する。
  - 各指摘の対応結果
  - 書き出し（PNG / GIF）の検証結果
  - 未解決の課題
