# T012 — 追加指示: 対象を「プロジェクトのテンプレート 42 ツール」に確定

クライアントから対象ページの指定があった（`https://flow.google.com/project/dd1466fd-f0ac-4733-9863-38fdcab8ecaf/tools` の「テンプレート」タブ）。`brief/BRIEF-v2-tools.md` を更新済み（§2 を 42 ツールに確定、§2.6 に Flow の実画面の UI パターンを追加、§3 の方針を追記）。作業中の成果物を次のとおり更新すること。

## 差分

1. **新規ツール 5 つを追加する**（Nano Banana 3 tools 節）。
   - **Blueprint Editor**: 2D 間取りエディタと、連動する 3D の部屋のブロックアウト
   - **Image Brush**: 切り抜きをスタンプブラシにする
   - **Collage**: 切り抜きのコラージュ（破れ紙、影、テープ）
   - **Sticker Maker**: 白フチ・光沢シェーダー・透過 PNG とシート
   - **Form Fill**: シルエットの内側を文字組みや画像で埋め、膨らんだ立体感を付ける
2. **Ribbit（試験運用版）と Video Granulator（動画）は別ツールにする。**
3. カテゴリは Flow の節に合わせる: **Nano Banana 3 tools / 画像 / 動画 / プロンプト / 試験運用版**。
   - Image Extract、SVG Editor、Parallax Poster は Nano Banana 3 tools 節に移す。
4. **Flow の実画面を参照する**（`brief/refs/flow/`）。
   - `project-tools-01〜07.png`: ツールライブラリ。マイ ツール / コミュニティ / テンプレートの切替、ヒーローのカルーセル、3 列のカード（プレビュー、3D 風アイコン、名前、作成者、説明）。
   - `tool-parallax-poster-01〜04.png`: ツール内部の全体像。空状態、エディタ、Exploded、Loop のプリセット。STRATA v1 と最も近く、Image Extract / Parallax Poster の UI の基準にする。
   - `tool-image-extract-01.png`、`tool-shader-effects-01.png`、`tool-svg-editor-01.png`: 空状態、フィルタタイルと仕上げのスライダー、レイヤーとツールバー。
   - アプリシェル: 左のプロジェクトナビ（開いたツールが並ぶ）、上部の「ツール / 編集」切替と白い「完了」ピル。
5. 方針の追記（BRIEF §3）
   - Flow の Generate / Create from prompt / プロンプト入力欄は、テンプレートや手続き的な生成に置き換える。
   - ツールライブラリは「マイ ツール / テンプレート」とし、コミュニティは空状態のみとする。
   - 「編集」モードはツールの設定・プリセットの編集とする。

## 部署ごとの対応

- **プラン部署**: `plans/PLAN-v2.md` の §3 のツール表と、`plans/issues.json` に 5 ツールを追加する。Ribbit と Granulator を分ける。カテゴリを修正する。ツールライブラリと app shell の issue に §2.6 を反映する。`plans/WAVES.md` も更新する。
- **デザイン部署**: `design/v2/` のツール UI 仕様表に 5 ツールを追加し、カテゴリを修正する。シェル・ライブラリ・Image Extract のモックアップを、Flow の実画面（上記の参照）に合わせて見直す。
