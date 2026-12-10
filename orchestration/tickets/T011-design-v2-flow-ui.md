# T011 — [デザイン部署 / Sonnet] UI v2: Google Flow 準拠の全面改修デザイン

あなたは STRATA プロジェクトの**デザイン部署**です。作業ディレクトリは `/Users/yu24/orca/design/.worktrees/design`（ブランチ `dept/design`）です。**書き込みは `design/` 配下のみ**とします（今回は主に `design/v2/`）。コードの変更、git の commit・push、長時間プロセスの起動は禁止です。デザイン部署の仕事はデザインの作成と添削だけです。

## 読むもの

1. `AGENTS.md`、`brief/BRIEF.md`（v1）、**`brief/BRIEF-v2-tools.md`（今回の要件。全ツールカタログ）**
2. v1 デザイン: `design/README.md`、`design/spec/DESIGN_SPEC.md`、`design/tokens/*`、`design/spec/icons.svg`、`design/_src/*.py`（SVG 生成スクリプト。流用してよい）
3. 現状の実装画面: `orchestration/artifacts/screens/v1-current-01.png`（テンプレート選択）、`v1-current-02.png`（Explode エディタ）、`v1-current-03.png`（2D ガラス）
4. **Flow の UI 参照（最重要）:**
   - `brief/refs/01-layer-explode-ui.png`: Flow の Image Extract の画面。黒背景、角丸のフローティングパネル、サムネイルとサイズ付きのレイヤー一覧、バージョンのチップ、Explode / 2D View のピル切替、Depth スライダー、白い全幅の Export ピル。
   - `brief/refs/flow/flow-tools-01.png`〜`06.png`: Flow のツール一覧。大きな細身のツール名、短い説明、アウトラインの「詳しく見る」ピル、左にプレビューと作成者カード。
   - `brief/refs/flow/flow-about-top.png`: ブランドのトーン。純黒、白いピルの CTA、写真グリッド。

## 目的

STRATA を「Flow の全ツールを切り替えて使えるスタジオ」にするための **UI v2** を設計します。**Flow の使いやすさと見た目に総合的に準拠し、既存の Plate v1 を置き換えます。** v1 の要件（背景グリッドと余白多め、中央のファインダー、3D レイヤー分解、ループの GIF 書き出し）は v2 でも中核として残します。

## 方針

- **Flow の言語に合わせる。** 純黒（#000 前後）のキャンバス、浮いた角丸パネル（16〜24px）、低コントラストの面（#131314 / #1E1F20 系）、ピル型のコントロールとセグメント、白いピルの主ボタン（Export など）、細身で大きなディスプレイ書体、Material Symbols Rounded 系のアイコン。
  - アクセント色は Flow に合わせて再定義する（v1 の Signal Orange を残すかどうかも判断し、理由を書く）。
- **書体:** UI は Google Sans Flex（OFL で配布されていれば）を第一候補とし、なければ Inter。和文は Noto Sans JP。CDN は使わず同梱する。可否は実装側で確認するため、代替のスタックも指定する。
- **アイコン:** Material Symbols Rounded（Apache-2.0、npm で同梱可能）を採用する。使うグリフ名の一覧を作る。
- **ツール切替:**
  - 左のツールレール（カテゴリ: Image / Video / Plan / Lab と、お気に入り）
  - ツールライブラリのギャラリー（Flow のツール一覧に準拠: 名前・説明・プレビュー・作成者・お気に入り・検索・カテゴリフィルタ）
  - 直近のツールのクイックスイッチ（⌘K のコマンドパレット）
  - プロジェクトのアセットドロワー（全ツール共通の素材棚）

## ツール UI のアーキタイプ（全ツールをどれかに割り当てる）

| 類型 | 説明 | 主なツール |
|---|---|---|
| A. Layer Stage | 3D / 2D のレイヤーエディタ。左にレイヤー、右にインスペクタ、下にフローティングのビュー切替 | Image Extract（既存エディタ）、Parallax Poster、Image Editor、SVG Editor、Character X-ray |
| B. Effect Stack | メディアと、積み重ねるエフェクト一覧、パラメータ | Shader Effects、pixelBento、Weirdcore、Datamosh、Story Sketch、Converge / Simple Sketch、Mask Magic |
| C. Sequence | クリップの列とタイムライン | Stringout Creator、Transition Machine、Type Overlays、Video Resizer、Ribbit / Granulator、Poster Designer、Video Sketch、Pose Text |
| D. Board | ドキュメントやボード型 | Storyboard Studio、Style Writer、Prompt Tree（バージョンツリー）、Grid Architect |
| E. Spatial | 空間ビューア | Scout360、DepthWarp 4D、Frame Deconstructor、3D Model Visualizer、Mockup、Shot / Scene Explorer |
| F. Live | カメラなどのライブ入力 | Webcam Set、Blob Tracking |

割り当ては変えてよいですが、理由を書いてください。

## 成果物（`design/v2/`）

1. `design/v2/README.md`: v2 の原則と v1 からの変更点。
2. `design/v2/spec/DESIGN_SPEC_V2.md`
   - §1 基礎（色、書体、余白、角丸、影 / ブラー、モーション）
   - §2 アプリシェル（ツールレール、トップバー、アセットドロワー、コマンドパレット、トースト）
   - §3 ツールライブラリ
   - §4 共通コンポーネント（ピルボタン、セグメント、スライダー、数値フィールド、レイヤー行、エフェクトカード、クリップ、ドロップゾーン、空状態）
   - §5 アーキタイプ A〜F のレイアウト仕様（グリッド、パネル寸法、余白多めの背景グリッドとファインダーの扱い）
   - §6 **全ツールの UI 仕様表**: ツールごとにアーキタイプ、パネル構成、コントロール一覧（名前、型、範囲、既定値）、書き出しの形式、空状態の文言
   - §7 書き出しダイアログ v2（GIF / PNG / PNG 連番 / WebM / ZIP）
   - §8 ショートカット、§9 アクセシビリティ、§10 実装への引き継ぎ（v1 からの置換対応表）
3. `design/v2/tokens/tokens.css` と `design/v2/tokens/tokens.json`（DTCG。viewport とパネル寸法の節を含む）
4. `design/v2/spec/icons.md`: Material Symbols のグリフ名の対応表（UI 箇所ごと）。
5. `design/v2/mockups/*.svg`（1440×900、xmllint で妥当であること）
   - `01-tool-library.svg`
   - `02-image-extract.svg`（既存エディタの v2 化。Explode 表示）
   - `03-effect-stack.svg`（Shader Effects）
   - `04-sequence.svg`（Type Overlays または Stringout）
   - `05-board.svg`（Storyboard Studio）
   - `06-spatial.svg`（DepthWarp 4D または Scout360）
   - `07-export-v2.svg`
   - `08-command-palette.svg`
   - 生成スクリプトは `design/v2/_src/` に置く（Python 推奨）。
6. `design/v2/spec/ACCEPTANCE_V2.md`: 実装の受け入れ基準（ID、優先度 P0 / P1 / P2、検証方法）。

## 完了時の返答

日本語で次を返してください。

- 主要な決定（アクセント色、書体、アーキタイプの割り当ての変更点）
- 成果物の一覧
- 実装時の注意点（上位 10 件）
