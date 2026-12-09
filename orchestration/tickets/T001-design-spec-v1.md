# T001 — デザイン仕様 v1（デザイン部署）

あなたは **デザイン部署**（Claude Sonnet）です。統括（PM）からのチケットに基づいて作業します。

## 作業場所と制約

- worktree: `/Users/yu24/orca/design/.worktrees/design`（ブランチ `dept/design`）
- **編集してよいのは `design/` 配下だけ。** コード（`src/` 等）は書かない。git の commit / merge もしない（統括が行う）。
- 最初に次を読むこと: `AGENTS.md`、`brief/BRIEF.md`、`brief/refs/*.png`（参考画像 6 枚。添付もしている）
- エンジニア部署（Codex）は、この仕様だけを見て UI を実装する。**曖昧さを残さず、数値（px・色・時間）で指定すること。**

## プロダクト

**STRATA**（作業名）。2D グラフィックと 3D オブジェクトを本物の 3D 空間に置き、レイヤーを奥行きで分解して編集し、完全ループするモーションを GIF で書き出す、キーグラフィック制作ツール。AI 生成機能は持たない。詳細は BRIEF。

## アートディレクションの方向（統括からの指定）

- **作品が主役で、UI は黙る。** ref 01 のような近黒・モノクロ・小さな文字・細い罫線のプロ向けツール。アクセントは 1 色だけ（ref 01 のシグナルオレンジ系を推奨。判断は任せる）。
- **背景グリッドと広い余白。** ビューポートは無限グリッドのワークスペース。中央の「ファインダー枠」（書き出し範囲）の周囲に十分な余白をとる。ref 06 のような技術図面的な精度感（十字線、目盛り、型番表記）を UI の装飾言語として控えめに使ってよい。
- グラデーション、グラスモーフィズム、絵文字のような、汎用 AI っぽい装飾はしない。階層は余白・サイズ・ウェイトでつくる。
- 8px グリッド（密な部分は 4px サブグリッド）。タイプスケールは 1 つ。書体は 2 系統まで（UI 用 sans とモノスペース）。日本語の文字組も考慮する。
- UI ラベルは英語推奨（ref 01 のようなツールの語彙）。ツールチップや空状態の文言の言語方針も決めること。

## 成果物（すべて `design/` 配下）

1. `design/README.md`: 目次、名称、デザイン原則（5〜7 項目）。
2. `design/tokens/tokens.css` と `design/tokens/tokens.json`: プリミティブとセマンティックの 2 層構造。
   - color（surface / border / text / accent / state / viewport の grid・frame・dim・selection・gizmo の XYZ）
   - typography（family / size / weight / line-height / letter-spacing）
   - space、radius、border、shadow、z-index、motion（duration / easing）
   - 命名は `--{category}-{concept}-{variant}`
3. `design/spec/DESIGN_SPEC.md`: 以下をすべて含める。
   - **レイアウト**（1440×900 基準、最小 1280×800）: TopBar / Layers パネル（左）/ Viewport（中央）/ Inspector（右）/ Timeline（下）/ ビュー操作のフローティングコントロール（ref 01 の Depth スライダーと 2D・Explode・Orbit の切替）。各領域の px 寸法、リサイズ時の振る舞い。
   - **ビューポート**: ワークスペースグリッド（minor/major の間隔・色・不透明度・遠方のフェード）、ファインダー枠（四隅のマーク、寸法ラベル例「1080 × 1350」、枠外の減光）、選択・ホバー時のアウトライン、変形ギズモの配色、ビュー切替の遷移（時間・イージング・カメラの角度）。
   - **コンポーネント仕様**: 構造、サイズ、全状態（default / hover / active / focus-visible / disabled / selected / mixed）。
     - Button（primary / secondary / ghost / icon）、Segmented、Slider、ドラッグでスクラブできる NumberField（ラベルをドラッグして値を変える）、ColorField、Select、Toggle、Tabs、Tooltip、ContextMenu、Modal、Toast、ProgressBar、LayerRow（サムネイル、種別アイコン、名前、寸法、目・鍵、ドラッグハンドル、ネスト）
     - アイコンセット（SVG パスまたは描画ルール）
   - **パネル詳細**
     - Layers: 追加メニューの構成。レイヤー種別は Text / Shape / Image / Marks / 3D Object / 3D Type。
     - Inspector: Transform / Depth / Appearance / 種別ごとのプロパティ / Material / Motion の各セクションの項目と並び。
     - Timeline: 再生、スクラブ、ループ尺、fps、ループ区間の表示。
     - Canvas 設定: アスペクト比、背景色、環境ライティング。
   - **画面・状態**: 起動時のテンプレートピッカー、編集中、画像のドラッグ＆ドロップ、Export ダイアログ（GIF / PNG / WebM のタブ、設定項目、進捗、完了時のプレビューとファイルサイズ、エラー）、空状態、ロック中、読込中。
   - **キーボードショートカット一覧** と、そのオーバーレイ（`?` で表示）。
   - **テンプレート 3 種のアートディレクション**: エンジニアがそのまま組めるように指定する。
     - 内容: 配色（HEX）、書体、文言、各レイヤーの一覧（種別・位置・寸法・Depth・素材・モーションのプリセットと値）、カメラモーション、ループ尺
     - (a) Explode ポスター（ref 01 着想。黒地・オレンジ・日本語の大見出し・ガラス球）
     - (b) ガラスのキャリブレーションチャート（ref 06 着想。クリーム地・技術グリッド・ガラスのトーラス/プリズム/球）
     - (c) ガラス文字（ref 02 着想。黒地・水平分割の押し出しガラス文字・シアンのアクセント）
     - 外部画像に依存しないこと（図形・文字・手続き生成テクスチャで構成する）。
4. `design/mockups/*.svg`: 1440×900 の高精細モックアップ。正しい SVG で、`<text>` は実テキスト、外部フォントは読み込まない（`font-family` にシステムフォントのフォールバックを書く）。
   - `01-editor-explode.svg`: メイン画面。テンプレート (a) を Explode 表示にした状態。
   - `02-editor-2d.svg`: 2D View。テンプレート (b) の Glass 素材を選択中で、Inspector に Material と Motion が見えている状態。
   - `03-export-gif.svg`: Export ダイアログ（GIF タブ、書き出し中の進捗）。
   - `04-components.svg`: コンポーネントシート（全状態を含む）。
   - `05-template-picker.svg`: 起動時のテンプレートピッカー。
5. `design/spec/ACCEPTANCE.md`: 実装をレビュー（添削）するときのチェックリスト。番号付きで、後続のレビュー R01 で使う。

## 完了時の返答（統括へ）

日本語で次を返す。

- 作成したファイルの一覧
- 主要なデザイン判断（5〜10 行）
- エンジニア部署への申し送り事項（実装上の注意）
