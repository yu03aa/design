# BRIEF v2 — Flow ツール群を内包するマルチツール・スタジオ化

v1（`brief/BRIEF.md`）の STRATA を土台に拡張する。v1 の要件（3D レイヤー分解、ループモーション、GIF 書き出し、背景グリッドと余白）はすべて維持する。

## 1. クライアント要望（原文の要約）

- Google Flow のプロジェクトのツールページ（`https://flow.google.com/project/dd1466fd-f0ac-4733-9863-38fdcab8ecaf/tools`）の**「テンプレート」タブにある全ツール**の機能を持たせる。**ツールは切り替えて使える設計**にする。
- UI は Google Flow を基準に、総合的に使いやすいデザインを採用する。**既存 UI も書き換える。**
- ワークスペースを細かく切り分け、GitHub に issue を立て、最適な手段と効率で実装する。**プランは Claude、実装は Codex。**

## 2. 対象ツール（正本: 上記ページの「テンプレート」タブ、42 ツール、2026-12-10 取得）

Flow の節の分け方をそのまま使う。画面の参照: `brief/refs/flow/project-tools-0{1..7}.png`。

### 2.1 Nano Banana 3 tools（8）

| ツール | Flow の説明 | STRATA での実装方針（生成 AI なし） |
|---|---|---|
| SVG Editor | Transform images into SVG layers | 画像をベクター化（色の量子化と輪郭追跡）して SVG レイヤーにする。テキスト・パス編集、サブレイヤーのグループ、曲面ラベル、影。書き出しは SVG / PNG |
| Image Extract | Turn images into layers | 既存の 3D レイヤー分解エディタ。画像を手動で切り抜いて（なげなわ・色域・マスク描画・輝度 / 深度のしきい値）レイヤーにし、Explode / Depth / 2D View で表示する |
| Parallax Poster | Turn 2D posters into 2.5D scenes | 既存エンジンを拡張し、Front / Exploded、Card / Framed、In / Loop / Out の 3 区間モーションのプリセット、深度バー、Spacing / Orbit、テンプレートを持たせる（参照: `tool-parallax-poster-0*.png`） |
| Blueprint Editor | Redesign a space by editing its floorplan | 2D の間取りエディタ（壁・ドア・窓・家具ブロック）と、それに連動する 3D の部屋のブロックアウトの描画（素材・ライティングのプリセット） |
| Image Brush | Turn objects into brushes | 画像から切り抜いたオブジェクトをスタンプブラシにする（間隔、散布、サイズ・回転のゆらぎ、筆圧）。ストロークは再編集できる |
| Collage | Combine image cutouts to make collages | 切り抜きを重ねるコラージュ。破れ紙の縁、紙の質感、影、マスキングテープ風の装飾、レイヤーの並べ替え |
| Sticker Maker | Design stickers on transparent backgrounds | 切り抜きに白フチ（輪郭のオフセット）、光沢やホログラムのシェーダー、ドロップシャドウを付け、透過 PNG とシートで書き出す |
| Form Fill | Fill an object with text and images | オブジェクトのシルエット（マスク）の内側を文字組みや画像パターンで埋め、距離場から作った法線で膨らんだ立体感を付ける |

### 2.2 画像（8）

| ツール | Flow の説明 | STRATA での実装方針 |
|---|---|---|
| Simple Sketch | Turn any drawing into a stylized image | スケッチキャンバスと NPR スタイライズ（トゥーン、インク、水彩風、マーカー）のシェーダー |
| Scene Explorer | Explore visuals for scenes based on an initial location | 3D シーンのロケーションのバリエーション（時間帯、天候風のライティング、霧、カメラ位置）をグリッドで比較する |
| Mockup | Comp your image into different environments | 3D モックアップシーン（看板・スマホ・ポスター・パッケージ・T シャツ）にテクスチャとして貼り、ライティングを合わせる |
| Image Editor | Transform objects, add text and adjust image sizing | 2D レイヤーエディタ。変形、テキスト、キャンバスのリサイズ・拡張、色調補正 |
| Shot Explorer | See your scene from new angles | カメラプリセット（ワイド・クローズ・俯瞰・あおり・ダッチ・オービット）とショットの一括書き出し |
| Mask Magic | Perform selective image edits using segmentation | 色域・エッジ・なげなわによる手続き的なセグメンテーション。マスク内のフィル・ぼかし・色置換・パッチ |
| Converge | Render your sketches | スケッチやブロックアウトを素材と環境のプリセットで「レンダリング」する（NPR から PBR 風まで） |
| Grid Architect | Create image grids and extract individual images from them | グリッドのレイアウト作成、タイルの分割と抽出、ZIP での書き出し |

### 2.3 動画（10）

| ツール | Flow の説明 | STRATA での実装方針 |
|---|---|---|
| Shader Effects | Apply customizable filters to your media | フィルタのタイル（LUT・Ghost・Split・Zoom・Mosaic・Oil・Halftone・ASCII など）と仕上げのスライダー（Bloom・Exposure・Contrast・Saturation・Shadows・Highlights・Temperature・Tint・Vignette）、Colorize（参照: `tool-shader-effects-01.png`） |
| Type Overlays | Add animated text to your videos | モーションタイポのプリセットを動画・作品の上に重ねる |
| pixelBento | Apply post-processing effects like lo-fi and glitch | レトロ・グリッチのプリセット（CRT・ピクセル化・ディザ・ノイズ・RGB ずれ） |
| Poster Designer | Create animated posters from your media | 素材からモーションポスターをレイアウトする（枠・タイトル・グリッドのテンプレート） |
| Video Sketch | Animate drawings on top of your videos | 描画ストロークに描き順・発光・流れのアニメーションを付けて重ねる |
| Transition Machine | Generate seamless transitions between your videos | クリップ間のトランジションのプリセット（ディゾルブ・ワイプ・ズーム・グリッチ・モーフ風・マッチカット） |
| Weirdcore | Fry, chop, melt and distort your videos | 溶解・スライス・引き裂き・フィードバックの歪みのプリセット |
| Video Resizer | Resize your videos into any aspect ratio | 9:16 / 1:1 / 16:9 などへのリフレーム（フィット・フィル・ぼかし背景、キーフレームでパン） |
| Stringout Creator | Stitch multiple video clips together | クリップの並べ替え・トリム・連結とプレビュー |
| Video Granulator | Play your videos like an instrument | グラニュラー再生（粒の長さ・密度・位置のゆらぎ）。キーボードや MIDI 風のパッドで演奏する |

### 2.4 プロンプト（5、STRATA では制作管理系に置き換える）

| ツール | Flow の説明 | STRATA での実装方針 |
|---|---|---|
| Character X-Ray | Develop your characters and their backstory | キャラクターシート（三面図枠、レイヤー X 線表示、設定・背景ストーリーのテキスト） |
| Style Writer | Turn your mood board into a style prompt | ムードボードの画像を解析（パレット、色温度、コントラスト、テクスチャ量）し、スタイル記述文を生成する（テンプレート文） |
| Storyboard Studio | Write a script, create the cast, and visualize a storyboard | 脚本エディタ、キャストカード、ショット枠のストーリーボード |
| Prompt Tree | Organize prompts using a branching structure | 分岐するバージョンツリー（ノード＝作品の状態。分岐・比較・ロールバック） |
| Story Sketch | Create storyboards that follow any visual style | 線画化・スタイルフィルタとコマ割りレイアウト |

### 2.5 試験運用版（11）

| ツール | Flow の説明 | STRATA での実装方針 |
|---|---|---|
| Frame Deconstructor | Deconstruct videos and gifs to create 3D sculptures | フレームを 3D に並べた「時間彫刻」とスライス表示 |
| Blob Tracking | Generate futuristic tracking effects | フレーム差分によるブロブ検出、追従する枠・ラベル・線の描画 |
| DepthWarp 4D | See your video in a new dimension | 画像・動画と深度マップ（輝度から推定、または手描き）による 2.5D カメラ移動 |
| Webcam Set | Drop yourself into footage | Web カメラ映像のクロマキー・輝度キーで素材に合成する |
| Datamosh | Add datamoshing effects to your videos | ブロック単位の動きベクトルを保持する疑似データモッシュ |
| 3D Model Visualizer | Use a 3D model to guide your image generation | プリミティブ・glTF の白モデルに素材・ライティング・カメラのプリセットを当てて描画する |
| Scout360 | Capture a 360 degree environment from an image | 正距円筒図法のビューア、画像からのパノラマ化（ミラーとブレンド）、スカイボックス書き出し |
| Ribbit | Perform videos live as the beat drives playback | WebAudio のビート検出でカットや速度変化をトリガーするライブ再生 |
| Whisk | Use images as prompts to visualize your ideas | 被写体・シーン・スタイルの 3 枠合成（マスク、ブレンド、カラートランスファー） |
| Pose Text | Add text labels that track a character in your video | 手動キーフレームと簡易トラッキング（テンプレートマッチング）でテキストを追従させる |
| 3D Face Swap | Swap your face with virtual characters | 生成 AI 必須のため範囲外。ツールとしては掲載し、`GeneratorProvider` 未設定の案内を出す |

### 2.6 Flow の UI パターン（実画面から採取、`brief/refs/flow/`）

- **アプリシェル**（`tool-*.png`）
  - 左にプロジェクトのナビ: すべてのメディア / キャラクター / シーン / ライブラリ（＋コレクション）/ ツール（＋作成。開いたツールがアイコン付きで並ぶ）/ ゴミ箱 / 折りたたむ。
  - 上部: 戻る、ツールのアイコンと名前、中央に「ツール / 編集」の切替、右にリセット・お気に入り・共有・全画面・その他、白いピルの「完了」。
- **ツールライブラリ**（`project-tools-*.png`）
  - 「マイ ツール / コミュニティ / テンプレート」の切替、大きなヒーローバナーのカルーセル、節ごとのカードグリッド。
  - カードは 3 列で、プレビュー画像、3D 風のツールアイコン、名前、作成者、その他メニュー、1 行の説明。
- **ツール内部**
  - 角丸の大きなコンテナの中に、左パネル（レイヤー / フィルタのタイル）、中央キャンバス、右インスペクタを置く。
  - 主な操作（Export / Save to grid / Save to gallery）は白いピル。
  - 空状態は中央のカード: 白い「Select from Flow」と、アウトラインの「Upload file」「Try sample」。テンプレートの一覧（レイヤー数付き）もここに出す。
- **Parallax Poster のエディタ**（`tool-parallax-poster-02〜04.png`、STRATA v1 と最も近い）
  - レイヤー行: 番号・サムネイル・名前・編集・表示・ロック。
  - 深度のサイドビューのバー、Spacing / Orbit、Front / Exploded、Card / Framed、ズーム。
  - Exploded 表示はドットグリッドの背景で、各レイヤーにラベルが付く。Reset view もある。
  - 下部は再生、時間、尺。右は Undo / Redo、Export、Canvas Media、Motion（In / Loop / Out、サムネイル付きのプリセット: None・Fade・Rise・Drop・Grow・Pop-up・From back・Spin / Parallax・Float・Sway・Breathe・Orbit・Glitch・Drift・Pulse・Depth wave）、Length・Starts at・Easing、Copy to all layers。

## 3. 方針（統括の決定）

- **生成 AI は内包しない（v1 の方針を継続）。**
  - AI 前提の機能は、ブラウザ内で決定的に動く手続き的な代替で実装する。
  - Flow の「Generate」「Create from prompt」「プロンプト入力欄」に相当する UI は、テンプレートや手続き的な生成（パラメータ指定）に置き換える。
  - 将来 AI を差し込めるよう、`GeneratorProvider` インターフェース（既定は無効）を設け、AI の有無を切り替えられる設計にする。
- **ツールは切り替え式にする。**
  - 全ツールが共通基盤（アセットライブラリ、レイヤー / 3D エンジン、タイムライン・ループ、エフェクトパイプライン、書き出し）を共有する。
  - ツールはそれぞれ独立したモジュール（`src/tools/<id>/`）とし、ツールレジストリに登録して遅延読み込みする。
  - ツールライブラリは Flow と同様に「マイ ツール（ユーザーが保存したプリセット付きのツール）/ テンプレート（組み込みの 42 ツール）」とする。コミュニティは範囲外で、空状態の案内のみとする。
  - 「編集」モードはツールの設定・プリセットの編集（コードやプロンプトではない）とする。
- **UI は Google Flow 準拠に全面改修し、既存の Plate v1 を置き換える（v2）。** 詳細は §2.6 のとおり。
- **ワークスペースの粒度は 1 issue = 1 ブランチ = 1 worktree。** worktree は Orca の慣習に合わせ、`/Users/yu24/orca/workspaces/design/<issue番号>-<slug>` に置く。

## 4. 体制

| 役割 | 担当 | 成果物 |
|---|---|---|
| 統括 | Cursor Agent | 要件書、issue 起票、ワークスペースの作成、振り分け、QA、統合 |
| プラン部署 | **Claude**（Opus） | 全体設計、issue の分解、各 issue の実装計画（`plans/`） |
| デザイン部署 | Claude Sonnet | Flow 準拠の UI v2 の仕様・トークン・モックアップ、添削（`design/`） |
| エンジニア部署 | **Codex** | issue ごとの worktree での実装 |
