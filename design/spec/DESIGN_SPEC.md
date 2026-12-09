# STRATA デザイン仕様 v1（DESIGN_SPEC）

対象: エンジニア部署（Codex）。この文書と `tokens/`・`mockups/` だけで UI を実装できるよう、寸法は px、色は HEX（または token）、時間は ms / s で書く。曖昧な形容詞（「少し」「適度に」）は使っていない。見つけたら ACCEPTANCE.md の R01 で指摘してほしい。

デザインシステム名: **Plate**（印刷の版・製図の図版。レイヤーを「版」として重ねる STRATA の UI 言語）。原則は `design/README.md` を参照。

## 0. 読み方

### 0.1 優先順位

数値が食い違った場合は次の順に正とする。

1. 本書の本文（挙動と数値）
2. `tokens/tokens.json` / `tokens.css`（値の唯一の出典。本書の HEX は同じ値を転記したもの）
3. `mockups/*.svg`（見た目の例示。透視と屈折は近似なので、**作品の描画は参考にしない**。UI の寸法・配置は信頼してよい）

### 0.2 座標と単位

| 項目 | 定義 |
|---|---|
| UI の px | CSS px（1x）。1440×900 を基準ウィンドウとする |
| ワールド座標 | 単位は **アートボード px**（キャンバス px と同じ）。+X = 右、+Y = 上、+Z = 手前（視聴者側）。原点 = キャンバス中心 |
| 画面座標 | 左上原点、+Y は下。ビューポート内オーバーレイはこの座標 |
| 角度 | 度（°）。回転は X, Y, Z の順（Euler XYZ）。右手系: **+Z（手前）から見て反時計回りが正**（Rot Z = +34° なら右端が上がる） |
| 時間 | モーションは位相 `phase ∈ [0,1)` で定義し、UI の時間表示は秒（`m:ss.hh`） |

### 0.3 状態の語彙

全コンポーネントで次の語を使う。

| 状態 | 意味 |
|---|---|
| `default` | 通常 |
| `hover` | ポインタが乗っている |
| `active` | 押下中 / ドラッグ中（pressed） |
| `focus-visible` | キーボードフォーカス（マウスクリックでは出さない）。2 px リング |
| `disabled` | 操作不可。理由があれば tooltip に出す |
| `selected` | 選択済み / オン |
| `mixed` | 複数選択で値が異なる / 部分的オン |

### 0.4 モックアップ索引

| ファイル | 内容 |
|---|---|
| `mockups/01-editor-explode.svg` | メイン画面。テンプレート (a) を Explode で表示。Kanji レイヤー選択中、Logotype ホバー |
| `mockups/02-editor-2d.svg` | 2D 表示。テンプレート (b)。Glass Torus 選択、Inspector に Material と Motion |
| `mockups/03-export-gif.svg` | Export ダイアログ（GIF タブ、レンダリング中 28/45） |
| `mockups/04-components.svg` | コンポーネントシート（全状態） |
| `mockups/05-template-picker.svg` | 起動時のテンプレート選択 |
| `mockups/06-icons.svg` | アイコン一覧と作図規則（補助） |

---

## 1. 基礎（Foundations）

### 1.1 色

ダーク一色。無彩色の階調 + アクセント 1 色（Signal Orange）+ 状態色 4 色。**グラデーション・ガラス効果・装飾的な影は UI に使わない**（フローティング要素の影のみ可）。

**サーフェス**

| 役割 | token | 値 | 用途 |
|---|---|---|---|
| app | `--color-surface-app` | `#0A0A0A` | ビューポート背景、起動画面、ウェルの底 |
| panel | `--color-surface-panel` | `#0F0F0F` | TopBar / Layers / Inspector / Timeline |
| raised | `--color-surface-raised` | `#141414` | フローティング操作、ダイアログ本体 |
| overlay | `--color-surface-overlay` | `#181818` | メニュー、セレクト、トースト |
| tooltip | `--color-surface-tooltip` | `#1F1F1F` | ツールチップ |
| control | `--color-surface-control` | white α0.05 | 入力・セカンダリボタンの塗り |
| control-hover / pressed | `--color-surface-control-hover` / `-pressed` | white α0.08 / α0.04 | 同上 hover / active |
| hover | `--color-surface-hover` | white α0.05 | 行・アイコンボタンの hover |
| pressed | `--color-surface-pressed` | white α0.10 | 同 active / selected（ニュートラル） |
| selected | `--color-surface-selected` | orange α0.12 | 選択行 |
| selected-muted | `--color-surface-selected-muted` | white α0.08 | 複数選択の 2 番目以降 |
| scrim | `--color-surface-scrim` | black α0.60 | モーダル背面 |

**ボーダー**: subtle white α0.06（入力の既定、内部区切り）/ default white α0.10（パネル境界、メニュー）/ strong white α0.20（hover）/ accent `#FF4A1C`（テキスト編集中、選択）。幅は常に 1 px（`--border-width-default`）。

**テキスト**

| 役割 | token | HEX | パネル上のコントラスト | 用途 |
|---|---|---|---|---|
| primary | `--color-text-primary` | `#EDEDED` | 16.4 : 1 | 値、名前、見出し |
| secondary | `--color-text-secondary` | `#A8A8A8` | 8.1 : 1 | ラベル、非選択タブ |
| tertiary | `--color-text-tertiary` | `#808080` | 4.9 : 1（AA） | 補助キャプション、単位 |
| disabled | `--color-text-disabled` | `#4A4A4A` | — | 無効時のみ。読ませる情報には使わない |
| inverse | `--color-text-inverse` | `#0A0A0A` | アクセント上で 5.9 : 1 | アクセント塗りの上の文字（**白は使わない**: 3.4 : 1 で不足） |
| accent | `--color-text-accent` | `#FF4A1C` | 5.7 : 1 | アクティブなタブ文字等（最小限） |
| danger | `--color-text-danger` | `#F2486B` | — | エラー文言、破壊的操作 |

**アクセント（Signal Orange）**: base `#FF4A1C` / hover `#FF6236` / pressed `#E03D12` / subtle α0.12 / muted α0.32 / on-accent `#0A0A0A`。**用途は次の 7 つに限る**: 選択（行・アウトライン）、プレイヘッド、ループ区間の縁、プライマリボタン、スライダー塗り・トグル ON、テキスト編集中の枠、フォーカスしていないが「いまここ」を示す点（FRAME 表示の点）。装飾に使わない。

**状態色**: success `#52CF8A` / warning `#F2B84B` / danger `#F2486B` / info `#4C9AFF`（各 α0.12 の subtle あり）。ギズモの Y 軸（緑）・X 軸（赤）・Z 軸（青）と同じ色相を使い、UI の意味と作品の軸が矛盾しないようにしている。

**フォーカスリング**: `--color-focus-ring` = white α0.90、幅 2 px、オフセット 1 px。**消さない**。`:focus:not(:focus-visible)` でのみ非表示。

ビューポート関連の色は §3 に、テンプレートのアート色は §10 にある。

### 1.2 タイポグラフィ

**フォントは 2 系統だけ**: Sans = Inter（UI 全般）、Mono = JetBrains Mono（数値・ラベル・技術表記）。ともに **アプリにバンドル**（CDN 不使用）。フォールバックは `tokens.css` の `--font-family-sans` / `--font-family-mono` に定義済み。

日本語は両スタックの後ろに `Hiragino Sans` → `Hiragino Kaku Gothic ProN` → `Noto Sans JP` → `Yu Gothic UI` → `Yu Gothic` → `Meiryo` を連ねる。

**サイズ尺度は 1 本**: 10 / 11 / 12 / 14 / 16 / 20 / 28 / 40（px）。ウェイトは 400 / 500 / 600 の 3 つ。

| role（token の `--type-*`） | family | size / line-height | weight | letter-spacing | 用途 |
|---|---|---|---|---|---|
| `overline` | mono | 10 / 16 | 500 | 0.08em（大文字化） | セクション見出し（Transform 等）、FPS・LOOP の小ラベル |
| `caption` | mono | 10 / 16 | 400 | 0.04em | 補助表記、寸法、ファイル情報 |
| `label` | sans | 11 / 16 | 500 | 0 | ボタン、タブ、セグメント |
| `body` | sans | 11 / 16 | 400 | 0 | フィールドラベル、説明文、メニュー項目 |
| `value` | mono | 11 / 16 | 400 | 0 | 数値入力、HEX、時刻（`tabular-nums`） |
| `name` | sans | 12 / 16 | 500 | 0 | レイヤー名、ダイアログ内の項目名 |
| `title-sm` | sans | 12 / 16 | 600 | 0 | パネルタイトル（Layers 等） |
| `title` | sans | 14 / 20 | 600 | 0 | ダイアログタイトル、カード名 |
| `heading` | sans | 16 / 24 | 600 | −0.01em | （予備） |
| `display` | sans | 20 / 28 | 600 | −0.01em | （予備） |
| `display-lg` | sans | 28 / 36 | 600 | −0.01em | 起動画面の見出し |
| `hero` | sans | 40 / 48 | 600 | −0.01em | （予備） |
| `wordmark` | sans | 11 / 16 | 600 | 0.24em | TopBar の「STRATA」 |

規則:

- **数値・単位・HEX・時刻・寸法は必ず mono**。`font-variant-numeric: tabular-nums`。桁が揃うこと自体が UI の装飾（製図的な印象）になる。
- 大文字化は `overline` だけ（CSS `text-transform: uppercase`。文字列自体は文頭大文字のまま持つ）。それ以外は文頭のみ大文字（sentence case）。
- 本文の最小は 11 px。10 px は mono のキャプションと overline 専用。
- 日本語（ユーザー作品の文字、レイヤー名）: `line-break: strict`、`overflow-wrap: anywhere`、固定幅 UI では `font-feature-settings: "palt" 0`（プロポーショナル詰めを使わない）。作品側（テンプレート）の見出しは字間を個別指定する（§10）。行高は日本語混在の行でも変えない（16 px 固定）。
- 文字揃え: 数値フィールドの値は左揃え、単位は右揃え。ラベルは常に左揃え。

### 1.3 スペーシングとグリッド

**8 px グリッド + 4 px サブグリッド**。2 px はアイコンと罫線の微調整にだけ使う。

| token | 値 | 主な用途 |
|---|---|---|
| `--space-0-5` | 2 px | アイコン内、セグメント内側パディング |
| `--space-1` | 4 px | フィールド間（XYZ 3 つ並び）、メニュー内側 |
| `--space-2` | 8 px | コントロール内側の左右、関連コントロール間 |
| `--space-3` | 12 px | セクション内の小区切り |
| `--space-4` | 16 px | パネル左右パディング、フローティングと端の距離 |
| `--space-6` | 24 px | ダイアログ内側、カード間 |
| `--space-8`〜`--space-20` | 32 / 40 / 48 / 64 / 80 | 起動画面の余白 |

コントロール高: `sm` 20 / `md` 24（標準）/ `lg` 32（TopBar の Export、ダイアログのフッターボタン）。行ピッチは 28（24 + 4）。

### 1.4 角丸・罫線・影・z-index

| 項目 | 値 |
|---|---|
| 角丸 | `none` 0（ドックパネル）/ `xs` 2（セグメント項目、スウォッチ）/ `sm` 4（ボタン・入力）/ `md` 8（メニュー、フローティング）/ `lg` 12（ダイアログ）/ `full`（トグル、プログレス） |
| 罫線 | `hairline` 1 px / `medium` 1.5 px（選択アウトライン、強調縁）/ `thick` 2 px（フォーカスリング） |
| 影 | `level-1` 0 4 16 rgba(0,0,0,.40)（ViewControl、ツールバー）/ `level-2` 0 8 24 rgba(0,0,0,.50)（メニュー、トースト、ツールチップ）/ `level-3` 0 24 64 rgba(0,0,0,.60)（ダイアログ）。ドックパネルに影は付けない（罫線のみ） |
| z-index | viewport-canvas 0 / viewport-overlay 10 / panel 20 / floating 30 / resize-handle 40 / menu 100 / tooltip 110 / backdrop 200 / modal 210 / toast 300 / drag-ghost 400 |

### 1.5 モーション

| 用途 | duration | easing |
|---|---|---|
| hover の色・背景変化 | 100 ms（`--motion-duration-hover`） | `standard` cubic-bezier(.2, 0, 0, 1) |
| 押下 | 0 ms（即時） | — |
| メニュー / セレクト / ポップオーバーの出現 | 160 ms、scale .98 → 1 + fade | `decelerate` cubic-bezier(0, 0, .2, 1) |
| メニュー等の消去 | 80 ms fade | `accelerate` cubic-bezier(.4, 0, 1, 1) |
| トースト出現 / 消去 | 160 ms（translateY −8 → 0 + fade）/ 120 ms | decelerate / accelerate |
| ダイアログ出現 | 200 ms（scale .98 → 1、translateY 8 → 0、fade） | decelerate |
| ダイアログ消去 | 120 ms fade | accelerate |
| セクション開閉 / タイムライン高さのスナップ | 240 ms | standard |
| **ビュー切替（2D / Explode / Orbit）** | **600 ms** | `view` cubic-bezier(.65, 0, .35, 1) |
| ツールチップ表示遅延 | 500 ms（消去は即時） | — |

`prefers-reduced-motion: reduce` では UI の transition を 0 ms にし、ビュー切替も即時（`--viewport-camera-transition-duration: 0ms`）。作品のループ再生は止めない（ユーザー作品のため）。

### 1.6 言語方針

- **UI 文言（ラベル、ツールチップ、メニュー、トースト、エラー、空状態）はすべて英語**。ローカライズはしないが、文言は 1 か所の辞書（例 `ui/strings.ts`）に集約し、将来の差し替えに備える。
- 日本語が現れるのは **ユーザー作品とレイヤー名だけ**。UI 側に日本語を混ぜない（テンプレート (a) のコピー「積層」「ストラタ」は作品）。
- 書式: ボタン・メニュー・タブ・フィールドラベルは短い名詞/動詞（"Export", "Use template", "Duplicate"）。説明文とエラーは完全な文で、末尾にピリオド。省略記号 `…` は追加入力が必要な項目だけ（"Image…", "Open project…"）。
- エラー文言の型: **何が起きたか。次にできること。**（例: "Export failed. Try again, or lower the size." ）。技術用語（WebGL 等）は詳細行にのみ出す。
- ツールチップの型: `Name` + ショートカットチップ。無効時は 2 行目に理由（"Disabled in 2D view"）。
- 数値の表記: 千の区切りなし、小数点はピリオド、負号は U+2212 ではなく ASCII `-`（入力しやすさ優先。寸法の「×」だけ U+00D7）。

---

## 2. レイアウト

### 2.1 基準ウィンドウ 1440 × 900

```
┌──────────────────────────────── TopBar 48 ─────────────────────────────────┐
│ Layers 272 │            Viewport 864 × 684              │ Inspector 304    │
│            │  ┌ tool bar            help ┐              │                  │
│            │  │       finder frame        │              │                  │
│            │  │                           │              │                  │
│ Canvas 152 │  │  axis   [ViewControl]  zoom│              │                  │
│            ├──┴────── Timeline 168 (viewport 列のみ) ────┤                  │
└────────────┴────────────────────────────────────────────┴──────────────────┘
```

| 領域 | 位置 (x, y) | サイズ | 備考 |
|---|---|---|---|
| TopBar | (0, 0) | 1440 × 48 | 下に 1 px 罫線 |
| Layers | (0, 48) | 272 × 852 | 右に 1 px 罫線。下端に Canvas セクション 152 px |
| Viewport | (272, 48) | 864 × 684 | 中心 (704, 390) |
| Timeline | (272, 732) | 864 × 168 | 既定 168、範囲 40〜320 |
| Inspector | (1136, 48) | 304 × 852 | 左に 1 px 罫線 |
| ViewControl | (544, 636) | 320 × 80 | ビューポート下端から 16、水平中央 |
| ツールバー | (288, 64) | 144 × 32 | ビューポート左上から 16 |
| Help `?` | (1096, 64) | 24 × 24 | ビューポート右上から 16 |
| Zoom チップ | (1056, 692) | 64 × 24 | ビューポート右下から 16 |
| 軸トライアド | 原点 (316, 688) | 軸長 20 | ビューポート左下から 44 |

### 2.2 リサイズの挙動

- **最小ウィンドウ 1280 × 800**。これ未満はページがスクロールする（レイアウトは崩さない）。最初の 1 回だけ info トースト "Best at 1280 × 800 or larger." を出す。
- **Layers（272）と Inspector（304）は固定幅**。ウィンドウが広がるとビューポートだけが伸びる（最大幅の制限なし）。
- ウィンドウ高が変わると、ビューポートが伸縮する（Timeline は固定高）。Layers の行リストは縦スクロール（スクロールバーは §4.17）。
- **Timeline の高さ**: 上端の 4 px の帯をドラッグして 40〜320 px。ダブルクリックで 40 px（折りたたみ）⇄ 直前の高さを往復。折りたたみ時はヘッダー行（再生・時刻・ループ・FPS・カメラ）だけが残る。
- ビューポートの寸法が変わるたびに、**フレーム枠を再フィット**する（§3.2）。ズーム倍率は変えない（Fit 状態なら Fit を維持）。
- 最小サイズ 1280 × 800 でのビューポートは 704 × 584。ViewControl（320 幅）・ツールバー・Help・Zoom は端から 16 px を保って収まる（ツールバー右端 288 + 144 = 432 ＜ Help 左端）。フレーム高は 0.64 × 584 = 374 が上限。

### 2.3 パネルの構造

- パネルは **罫線で区切る**（影なし、角丸なし）。背景は `--color-surface-panel`。
- パネルヘッダー高 40、セクションヘッダー高 32、フィールド行ピッチ 28、フィールドラベル幅 48、左右パディング 16。
- セクションの開閉状態（Inspector）は種別ごとに保存し、次回も維持する。既定: Transform / Depth 展開、Appearance 折りたたみ、種別固有・Material・Motion 展開。
- キーボードのフォーカス順: TopBar → Layers → ビューポート → Timeline → Inspector。`F6` / `⇧F6` で領域間を移動。

---

## 3. ビューポート

作品が主役。ビューポートは「暗い作業机 + 製図の方眼 + 中央の撮影枠」で構成し、UI の存在感は枠とグリッドの線だけにする。

### 3.1 レイヤー構成（下から上）

1. ビューポート背景 `#0A0A0A`（`--color-viewport-bg`）
2. ワークスペースグリッド（XY 平面、z = −2 px。Background レイヤー（z = 0）の 2 px 背面）
3. シーン（レイヤー平面と 3D オブジェクト）
4. 枠外の減光（scrim）
5. ファインダー枠（線・コーナーマーク・目盛・寸法ラベル）
6. 選択・ホバー・ギズモ・スナップガイド・ライトヘルパー
7. フローティング UI（ツールバー、Help、ViewControl、Zoom、軸トライアド、読み出しチップ）

**グリッド・ギズモ・選択枠・減光・枠の装飾は書き出しに含めない**（エンジンは 3 のシーンだけを枠の矩形でクロップして書き出す）。

### 3.2 ファインダー枠（書き出し範囲）

- 枠の位置は **画面に固定**（ビューポート中央）。どのビューでも枠内がそのまま書き出される。
- **フィット則**: 枠の画面サイズ = キャンバス（W × H）を `fit` 倍したもの。`fit = min(0.64 × Vh / H, 0.72 × Vw / W)`（Vw, Vh = ビューポート幅・高さ）。基準では、4:5（1080 × 1350）で枠 350 × 438（fit 0.324 = 32 %）、16:9（1920 × 1080）で 622 × 350（fit 0.324）。余白がこれだけ広いのは意図（作品を窮屈にしない）。
- **枠の線**: 1 px、white α0.40（`--color-viewport-frame-line`）。
- **コーナーマーク**: 四隅に L 字、腕の長さ 16 px、太さ 1.5 px、white α0.90、枠の外側エッジに 0.75 px 外へ寄せて描く。
- **目盛**: 上辺と左辺の外側。枠の端から 6 px 離して、**エクスポート px で 100 刻み**（長さ 4 px）、**500 刻み**（長さ 8 px）。white α0.32、1 px。
- **レジストレーション十字**: 右辺・下辺それぞれの中央に、枠から 16 px 外側。10 × 10 px の十字、white α0.32、1 px。
- **寸法ラベル**: 枠の上辺の上 22 px（ベースライン）に mono 10 px / `#A8A8A8` / 字間 0.04em。左端揃えで `1080 × 1350`（× は U+00D7、前後に半角スペース）、右端揃えでアスペクト `4:5`。
- **枠外の減光**: 枠の外側すべて（グリッド、枠外にはみ出したレイヤー、3D オブジェクト）に `rgba(10,10,10,0.60)` を重ねる（evenodd の穴あきパスで描画）。背景自体は同色なので変化しない。枠にまたがるレイヤーは **枠内は 100 %、枠外は 40 %** で見える（作品がどこで切れるかが一目でわかる）。
- 枠内のグリッド: Background レイヤー（不透明）が覆うため見えない。Background を非表示にするとグリッドが枠内でも見える（その場合も書き出しには含まれない）。

### 3.3 ワークスペースグリッド

| 項目 | 値 |
|---|---|
| 平面 | XY 平面、z = −2 px、原点 = キャンバス中心 |
| 間隔 | minor 60 px / major 300 px（5 本ごと）。ワールド（アートボード px）単位 |
| 線幅 | 画面上 1 px 固定 |
| 色（scrim 前） | minor white α0.10 / major white α0.20。scrim 後は枠外で約 4 % / 8 % |
| 軸線 | X 軸: `#F2486B` α0.45 / Y 軸: `#52CF8A` α0.45（原点を通る線のみ） |
| 遠方フェード | カメラターゲットからの距離（グリッド面上）が **800 px から減衰を開始し、2400 px で α 0**（smoothstep、放射状） |
| LOD | minor の画面上間隔が **6 px 未満で非表示、12 px 以上で全表示**（間は線形に α を上げる）。major は常に表示 |
| 斜入射フェード | 視線とグリッド面のなす角が浅いとき α を下げる: `alpha *= smoothstep(0.05, 0.25, sin(elevation))` |
| 表示切替 | ツールバーの Grid トグル（既定 ON）。`⇧G` |

### 3.4 選択とホバー

| 要素 | 仕様 |
|---|---|
| 選択アウトライン | 1.5 px、`#FF4A1C`。外側に **黒 α0.55 の 3.5 px ハロー**（オレンジの作品上でも見えるようにする） |
| 選択ハンドル | 四隅に 6 × 6 px の正方形、塗り `#FFFFFF`、枠 `#FF4A1C` 1.5 px（Scale ツールのとき 8 点に増える） |
| ホバーアウトライン | 1 px、white α0.72。ハローなし。選択中のレイヤーにはホバーを出さない |
| 複数選択 | 各レイヤーに 1 px のアクセント線（ハンドルなし）+ 全体の外接矩形にハンドル |
| ロック中 | ホバー・選択ともに出さない（クリックは背面のレイヤーに通す） |
| 読み出しチップ | 選択矩形の右下から (+8, +8) の位置。高さ 20、`raised` 塗り + 罫線、mono 10 px。`名前`（`t1`・500）+ 12 px 空けて `寸法`（`t3`）。ドラッグ中は `ΔX +12  ΔY -4` に置き換える |
| 3D オブジェクトの矩形 | **画面投影のタイトな外接矩形**（透視後の AABB）。回転した矩形は選択枠も回転しない |

### 3.5 ギズモ

画面上で**常に一定サイズ**（ズームしても変わらない）。原点は選択レイヤーの中心（複数選択は外接中心）。

| 項目 | 値 |
|---|---|
| 軸の色 | X `#F2486B` / Y `#52CF8A` / Z `#4C9AFF`。ホバー・ドラッグ中のハンドルは `#FFFFFF` |
| 移動（W） | 各軸 64 px の線（2 px、下に黒 α0.5 の 4 px 縁取り）+ 先端の矢じり（長さ 12、半幅 4.5、先端は 74 px）。XY 面ハンドル: 軸方向 20〜38 px の 18 × 18 px 正方形、塗り `#4C9AFF` α0.30、線 `#4C9AFF` 1 px。中心点: 半径 3.5、白 |
| 回転（E） | 軸ごとの円環、半径 56 px、2 px、軸色 α0.9。外周に半径 64 の白 α0.30 の細線（画面平面回転） |
| 拡縮（R） | 軸端に 8 × 8 px の立方体（軸色）、中心に 10 × 10 px の白い立方体（一様拡縮） |
| 視線と軸が一致 | 軸の投影長が **100 ワールド px あたり 6 px 未満**になる軸は、矢印の代わりに **半径 9 px・2 px の輪** を描く（深さ方向のドラッグ用ハンドル）。2D 表示の Z 軸がこれにあたる |
| ヒット半径 | 軸線・ハンドルとも 8 px |
| ドラッグ中 | 拘束軸を画面端まで延ばす 1 px の線（軸色 α0.4）。読み出しチップに値を表示 |
| スナップ（`G`） | 位置 10 px、回転 15°、拡縮 0.05 の刻み。**⌘（Ctrl）を押している間は反転**（ON なら一時 OFF）。スナップ対象のガイド（フレーム中心線・フレーム縁・他レイヤーの縁）は 6 px 以内で吸着し、`rgba(255,74,28,0.56)` の 1 px 線で表示 |

### 3.6 軸トライアド・Zoom チップ

- **軸トライアド**: ビューポート左下（原点は左端から 44、下端から 44）。軸長 20 px、2 px、軸色。ラベル X / Y / Z は mono 10 px / 500、軸色、先端から 8 px 外側。原点に半径 2.5 の白点。カメラ姿勢に追従。軸が視線と一致する場合（2D 表示の Z）は半径 5 の輪 + ラベルを (+12, +14) に置く。
- **Zoom チップ**: 右下（右端・下端から 16）。64 × 24、`raised` + 罫線、mono 11 の `32%` + chevron。クリックでメニュー（Fit / 50 % / 100 % / 200 %）。`100 %` = キャンバス 1 px が画面 1 px。範囲 12.5〜400 %。Fit は §3.2 の値。

### 3.7 ビュー（2D / Explode / Orbit）

**奥行きの式**（BRIEF の決定事項）: `z = 並び順 × Depth × 分解係数 + レイヤー固有 Z`（並び順は背面 = 0）。分解係数は 2D = 0、Explode / Orbit = 1。

| ビュー | yaw | pitch | fov（垂直） | 分解係数 | 枠のフレーミング | 備考 |
|---|---|---|---|---|---|---|
| **2D** | 0° | 0° | 14° | 0 | Background がちょうど枠に収まる（z = 0 の平面の拡大率 = fit） | 正面、ほぼ平行投影。Depth スライダー無効 |
| **Explode** | −38° | 14° | 24° | 1 | スタックの投影外接矩形を、枠内に収める倍率の **1.22 倍**（外側のレイヤーは枠からはみ出し、減光される） | カメラは −X 側（左手前）から見る。手前のレイヤーは右へずれる。固定視点 |
| **Orbit** | Explode から開始 | 同左 | 24° | 1 | 同左 | 自由に回せる。pitch は ±85° に制限、yaw は無制限 |

- カメラ距離はシーン中心（Explode の中心 z = 全レイヤー Z の平均）への距離で、`fov` とフレーミング倍率から導出する。
- **切り替え**: ツールバー下の ViewControl のセグメント、または `1` / `2` / `3`。yaw・pitch・fov・分解係数・フレーミング倍率を **600 ms、cubic-bezier(.65, 0, .35, 1)** で補間。補間中の再切替は現在値から新しい 600 ms を始める（キューしない）。補間中も編集可能。
- **Depth スライダー**（ViewControl 内）: 範囲 0〜240 px、既定 80、刻み 1。値は mono 11 で `80 px`。2D では無効（`disabled` 表示 + ツールチップ "Disabled in 2D view"）。Explode 呼吸（タイムライン）が有効なら、ここに出る値は **基準値**（呼吸の中心）。
- **Orbit の操作**: 空き領域の左ドラッグ = 周回、右ドラッグ / `Space` + ドラッグ / 中ボタン = パン、ホイール = ズーム（`Zoom` チップと連動）、`⌥` + ホイール = ドリー（カメラ距離）、空き領域のダブルクリック = Explode の既定姿勢へ戻す（600 ms）。
- **Explode で空き領域をドラッグ**すると Orbit に昇格する（セグメントも追従、補間なし）。**2D で空き領域をドラッグ**すると矩形選択（マーキー）。Shift + ドラッグはどのビューでもマーキー。
- 2D 表示の拡大率は透視で ±2 % 程度レイヤー間に差が出る（fov 14° のため）。これは仕様（完全な平行投影にはしない）。

### 3.8 ViewControl（ビュー操作パネル）

320 × 80、`raised`、角丸 8、罫線 + `shadow-float`。ビューポート下端から 16、水平中央。

| 要素 | 位置（パネル左上基準） | 仕様 |
|---|---|---|
| ラベル "Depth" | (16, 28 ベースライン) | 11 / 400 `t2`（2D では `t_dis`） |
| スライダー | x 64、y 16、幅 184、高 24 | §4.3 |
| 値 | 右端 −16、ベースライン 28 | mono 11 `t1`、右揃え、`80 px` |
| セグメント | (12, 44)、幅 296、高 24 | 3 等分（各 97.3 px）。アイコン 16 + ラベル 11/500、間 6 px、内容を中央揃え。選択は `#2E2E2E`（`--color-surface-segment-selected`）、文字 `#FFFFFF` |

---

## 4. コンポーネント

共通: コントロール高は 24（標準）、`focus-visible` はリング 2 px / オフセット 1 px / `#FFFFFF` α0.90、角丸はコンポーネントごとに明記。`hover` の背景変化は 100 ms。`disabled` はポインタイベントを受けず、`not-allowed` カーソルは使わない（通常カーソル）。

### 4.1 Button

| バリアント | 寸法 | default | hover | active | selected |
|---|---|---|---|---|---|
| **primary** | 高 24 / 32、角丸 4、左右 12、アイコン 16 + 間 6 | 塗り `#FF4A1C`、文字 `#0A0A0A` 500 | 塗り `#FF6236` | 塗り `#E03D12` | —（トグルにしない） |
| **secondary** | 同上 | 塗り white α0.05 + 罫線 α0.10、文字 `t1` | 塗り α0.08 + 罫線 α0.20 | 塗り α0.04 | 塗り white α0.12 + 罫線 α0.20 |
| **ghost** | 同上 | 塗りなし、文字 `t2` | 塗り white α0.05、文字 `t1` | 塗り α0.10 | 塗り α0.10、文字 `t1` |
| **danger** | secondary と同形 | 文字 `#F2486B` | 塗り `#F2486B` α0.12 + 罫線 α0.50 | 塗り α0.20 | — |
| **icon** | 24 × 24（TopBar は 24）、アイコン 16 中央 | アイコン `t2` | 塗り white α0.05、アイコン `t1` | 塗り α0.10 | 塗り α0.10 + `t1`。**ツール選択はアクセント版**: 塗り orange α0.12 + アイコン `#FF4A1C` |

- 共通 `focus-visible`: 状態の見た目に加えてリング。`disabled`: primary は塗り white α0.06 + 文字 `#4A4A4A`、他は罫線 α0.06（塗りなし）+ 文字 `#4A4A4A`、アイコンも `#4A4A4A`。
- 文字サイズ: 高 24 → 11/500、高 32 → 12/500。ラベルは中央揃え。最小幅 24（icon）/ 48（文字）。
- ショートカット付きのボタン（Export）はラベル右に kbd チップを出さない（ツールチップで示す）。

### 4.2 Segmented

- 外枠: 塗り white α0.05、罫線 α0.10、角丸 4、内側パディング 2 → 項目高 20（全高 24）。項目: 角丸 2。
- 項目幅は内容に応じて 32〜72（2〜3 文字: 32〜40、"Explode" 64、数値 30〜36）。ビュー切替・Axis の等分は例外（ViewControl は 3 等分）。
- 状態: default = 文字 `t2` / hover = 塗り white α0.06 + `t1` / **selected** = 塗り `#2E2E2E` + 文字 `#FFFFFF` / focus-visible = 項目ごとにリング（角丸 2）/ disabled = 文字 `#4A4A4A`（全体）/ **mixed** = どれも選択されていない。
- キーボード: `←` `→` で移動、`Home` / `End`、移動と同時に選択（radiogroup 挙動）。
- アイコンのみの項目は 32 × 20、ツールチップ必須。

### 4.3 Slider

- ヒット領域 高 24。トラック 2 px（white α0.14、角丸 1）。塗り `#FF4A1C`（左から。**双極（center）はゼロ位置から**、ゼロに高さ 8 px・α0.3 の目盛り）。サム: 直径 12、`#FFFFFF`。
- hover: サム周りに直径 20、white α0.10 の円。**active（ドラッグ）**: 直径 24、orange α0.24 の円。focus-visible: 直径 18 の 2 px リング（サムの外側）。disabled: トラック white α0.08、塗り・サム `#4A4A4A`。**mixed**: 塗りなし、サムは中空（塗り panel、枠 `t2` 1.5 px、直径 10.5）。
- キー: `←` `→` ±1 ステップ、`⇧` で ×10、`Home` / `End`、ダブルクリックで既定値。ドラッグ中 `⇧` で ×0.1 の精度。
- 隣に必ず NumberField（幅 56〜72）を置く。値の編集は NumberField が正。

### 4.4 NumberField（ドラッグスクラブ）

- 高 24、塗り white α0.05、罫線 α0.06（subtle）、角丸 4。**ラベル**（"X", "Y", "W" など mono 10/500 `t3`）が左 8 px、値は mono 11 `t1` でラベルの 18 px 後ろ。単位（"px", "%", "s"）は右端 −8 px、mono 10 `t3`、右揃え。ラベル無しの場合は値が左 8 px から。
- **スクラブ**: ラベル上でカーソルが `ew-resize`。ラベルを左右にドラッグすると、**1 px = 1 ステップ**（既定 1、小数フィールドは 0.01）。`⇧` で ×10、`⌥` で ×0.1。ドラッグ中は罫線 orange α0.32、ラベル `#FF4A1C`、ポインタロック（`requestPointerLock`）で画面端に当たらないようにする。
- **編集**: 値のクリック（またはラベルのダブルクリック）で全選択状態の入力へ。塗り `#0A0A0A`、罫線 `#FF4A1C` 1 px、キャレットアクセント。`Enter` で確定、`Esc` で取消、`Tab` で次のフィールド、`↑` `↓` で ±1 ステップ（`⇧` ×10、`⌥` ×0.1）。式（`+10`、`*2`）は v1 では不要。
- 範囲外は確定時に黙ってクランプ。不正な入力は罫線を `#F2486B` に 1 s 光らせて元の値に戻す。
- `hover`: 罫線 α0.10 + 塗り α0.08 / `focus-visible`: リング / `disabled`: 罫線なし、塗り α0.03、文字 `#4A4A4A` / **mixed**: 値の位置に `—`（`t3`）。入力すると全対象に同じ値を設定。
- 3 つ並び（X Y Z）: 各 72 幅、間隔 4（ピッチ 76）、フィールド開始 x = Inspector 左 + 64。

### 4.5 ColorField

- 高 24、塗り・罫線は NumberField と同じ。スウォッチ 16 × 16（角丸 2、罫線 `strong` 1 px）が左 4 px、HEX は mono 11 `t1`（大文字、`#` 付き）が x + 28。クリックでポップオーバー（`open` = 罫線 `strong`）。
- **mixed**: スウォッチを対角で 2 分割（`#262626` / `#8A8A8A`）、文字 "Mixed"（`t3`）。**alpha < 1**: スウォッチ下にチェッカー（`#1A1A1A` / `#262626`、4 px 角）。幅 120 以上のときだけ右端に `60%` を表示。**disabled**: スウォッチ α0.35、文字 `#4A4A4A`、罫線なし。
- **ポップオーバー**（`ColorPopover`）: 幅 232 × 高 216、`overlay` 塗り、角丸 8、罫線 + `shadow-popover`。フィールドの下に 4 px 空けて出し、足りなければ上へ反転。内容（パディング 8）: SV 平面 216 × 112（角丸 4、リング直径 12 の白 1.5 px + 黒 α0.5 の縁）→ 色相スライダー 216 × 10（角丸 5、サム 直径 14・白枠 2 px）y +130 → アルファスライダー 216 × 10（チェッカー下地）y +146 → 行 y +164（スポイトの icon ボタン 24 + HEX 数値 100 + A 数値 80 `%`）→ スウォッチ行 y +192（20 × 16、角丸 3、ピッチ 28、最大 8 個。現在のテンプレートのパレットと最近使った色）。`Esc` で閉じる。スポイトは `EyeDropper` API がある環境だけ表示。

### 4.6 Select

- 高 24、塗り・罫線は NumberField と同じ。値は 11/400 `t1`、左 8 px。先頭アイコン（任意、16 px）がある場合は値が x + 28。右端に chevron-down 16 px（`t2`）。
- 状態: hover = 罫線 α0.10 + 塗り α0.08 / **open** = 罫線 α0.20、chevron-up / focus-visible = リング / disabled = 塗り α0.03・文字 `#4A4A4A` / **mixed** = 値 "Mixed"（`t3`）。
- **メニュー**: トリガーの下 4 px、幅 = トリガー幅（最小 144）、`overlay` + 角丸 8 + 罫線 + `shadow-popover`、項目高 24（§4.9 と同じ）。選択項目に check アイコン。最大 8 項目分の高さ（200）でスクロール。`↑` `↓` / 頭文字ジャンプ / `Enter` / `Esc`。画面下に収まらないときは上へ反転。

### 4.7 Toggle

- 28 × 16、角丸 8。サム直径 12。OFF: トラック white α0.14、サム `#A8A8A8`（x + 8 の中心）。ON: トラック `#FF4A1C`、サム `#FFFFFF`（x + 20）。hover: OFF = α0.20 / ON = `#FF6236`。**active**: サム周りに直径 18 の white α0.12。focus-visible: リング（角丸 8）。disabled: OFF = α0.06 + サム `#4A4A4A`、ON = `#4A4A4A` α0.5。**mixed**: トラック orange α0.4、サム `#EDEDED` が中央（x + 14）。
- ラベルは右 8 px、11/400 `t1`。クリック領域はラベルを含む。`Space` で切替。

### 4.8 Tabs

- 高 40（ダイアログ）。ラベル 11/500。非アクティブ `t2`、**active** = `t1` + 下に **2 px のアクセント下線**（ラベル幅いっぱい、タブ下端の罫線の上）。hover = `t1`、focus-visible = ラベルの周囲 6 px 外側にリング（角丸 4）、disabled = `#4A4A4A`。タブ間隔 24、左端はダイアログ内側パディングに揃える。
- バッジ（"BETA"）はラベル右 6 px、mono 10 `t3`。
- `←` `→` で移動（自動アクティブ化）、`Home` / `End`。

### 4.9 Tooltip

- 塗り `#1F1F1F`、罫線 α0.10、角丸 4、`shadow-popover`。パディング 左右 8、上下 4（1 行の高さ 24、2 行 40）。1 行目: 名前 11/500 `t1`、ショートカットは右に 8 px 空けた kbd チップ（高 16、角丸 3、塗り white α0.10、mono 10 `t2`）。2 行目: 理由 10/400 `t3`。最大幅 240 で折り返し。
- 表示遅延 500 ms、消去は即時（100 ms フェード）。対象から 6 px、既定は下。収まらなければ反転。押下・ドラッグ開始で消す。キーボードフォーカスでは 0 ms で表示。

### 4.10 ContextMenu

- 幅 200（最小 144）。塗り `overlay`、角丸 8、罫線、`shadow-popover`。内側パディング 4。項目高 24、項目の角丸 4（左右 4 インセット）、アイコン 16 が左 12、ラベル 11 が x + 36、ショートカット mono 10 `t3` が右 −12、サブメニュー矢印（chevron-right）が右 −28。
- 状態: hover（キーボード選択含む）= 塗り white α0.08 / disabled = 文字・アイコン `#4A4A4A` / **danger** = 文字・アイコン `#F2486B`。区切り: 高 9 px、罫線は左右 8 インセット。セクション見出し: overline（`t3`）、高 24。
- サブメニュー: 親項目の右に 4 px 空けて、親項目と上端を揃える。ホバー 150 ms で開く。`→` で開く / `←` で閉じる。
- **Add layer**（Layers の `+`、キャンバス上の右クリック > Add）: Text `T` / Shape ▸（Rectangle, Ellipse, Line, Polygon, Star）/ Image… `⌘I` / Marks ▸（Grid, Crosshair, Ruler, Registration, Barcode, Corner Frame, Label）/ — / 3D Object ▸（Sphere, Torus, Box, Prism, Cylinder, Capsule, Ring）/ 3D Type。
- **Layer**（行の右クリック）: Rename `F2` / Duplicate `⌘D` / — / Bring Forward `]` / Send Backward `[` / — / Hide `H` / Lock `L` / Paste Style（無効の例）/ — / Delete `⌫`（danger）。

### 4.11 Modal

| サイズ | 幅 | ヘッダー | フッター | 用途 |
|---|---|---|---|---|
| sm | 320 | 48 | 56 | 確認（Delete 3 layers? など） |
| md | 560 | 56 | 72 | ショートカット、設定系 |
| lg | 880 | 56 | 72 | Export |

- 塗り `raised`、角丸 12、罫線、`shadow-dialog`。背面 `scrim`（black α0.60、ブラーなし）。画面中央に配置（高さは内容、最大 `100vh − 48`）。ヘッダー: タイトル 14/600 が左 24（sm は 20）、close アイコンボタン 24 が右 16。ヘッダーとフッターの上に罫線 1 px。フッターのボタンは右揃え・高 32・間隔 8（sm は右 20）。**破壊的操作は右端、Cancel はその左**。
- 出現 200 ms、消去 120 ms（§1.5）。**フォーカストラップ**。`Esc` で閉じる（Export のレンダリング中は無効 — Cancel ボタンで中止）。背面クリックでは閉じない。開いたときのフォーカスは最初の入力、なければ主ボタン。

### 4.12 Toast

- 幅 320（最小 280・最大 400）。塗り `overlay`、角丸 8、罫線、`shadow-popover`。高 40（題のみ）/ 56（題 + 説明）。アイコン 16（成功 `#52CF8A` / エラー `#F2486B` / 情報 `#4C9AFF` / 警告 `#F2B84B`）が左 12、題 12/500 が x + 36、説明 11/400 `t2`、アクション（11/500 `t1`、例 "Download", "Retry"）が右、close 16 `t3` が右 12。
- **位置**: ビューポートの上端中央、TopBar の下 16 px（`(704 − 160, 64)`）。複数は下へ 8 px 間隔で積み、最大 3 つ（4 つ目で最古を消す）。
- 自動消去: success / info 4000 ms、error 8000 ms（ホバー中は停止）。アクション付きは 8000 ms。エラーは同じ内容を重複させない。

### 4.13 ProgressBar

高 4、角丸 2、トラック white α0.10。バリアント: default（塗り `#FF4A1C`）/ complete（`#52CF8A`）/ error（`#F2486B`、止まった位置のまま）/ **indeterminate**（幅 30 % のセグメントが 1.2 s・linear で −30 % → 100 % を繰り返す）。最小表示幅 4 px。数値は隣に mono 11 で出す（バーの中には書かない）。`role="progressbar"` に `aria-valuenow`。

### 4.14 LayerRow

高 48、幅 256（Layers パネル内、左右 8 のインセット）。

| 要素 | 位置（行左上基準） | 仕様 |
|---|---|---|
| ドラッグハンドル | x 4、y 16、16 × 16 | grip アイコン。default は `#4A4A4A`、行ホバー / ドラッグ中は `t2` |
| サムネイル | x 24、y 8、32 × 32 | 角丸 4 + 罫線 `default`。透過はチェッカー下地。種別アイコンで代用する場合は中央に 16 |
| 名前 | x 64、ベースライン 21 | 12/500 `t1` |
| 種別アイコン + 寸法 | アイコン (63, 27) 12 px、寸法 x 80 ベースライン 37 | アイコン `t3`、寸法 mono 10 `t3`（`460 × 846`） |
| 表示トグル（eye） | x 右 −52、y 16 | 16 px。通常は非表示、**行ホバーで `t3`**。**非表示のレイヤーは常時表示**（eye-off、`t2`） |
| ロック（lock） | x 右 −28、y 16 | 同上（ロック中は常時 lock `t2`） |

| 状態 | 見た目 |
|---|---|
| default | 背景なし |
| hover | 塗り white α0.05。eye / unlock を `t3` で表示 |
| **selected** | 塗り orange α0.12 + 左端に **2 px × 36 px のアクセントバー**（上下 6 px インセット、角丸 1） |
| selected + hover | 塗り orange α0.16 |
| multi-select（2 番目以降） | 塗り white α0.08（アクセントバーなし） |
| **hidden** | サムネイル α0.4、名前 `#4A4A4A`、eye-off を常時表示 |
| **locked** | lock を常時表示。Background は初期状態でロック |
| **dragging** | 塗り `#1F1F1F`、罫線 `strong`、影 `shadow-float`、元の位置は α0.3 で残す。**ドロップ位置は 2 px のアクセント線 + 左端に直径 6 のドット**（行の境界に表示） |
| rename | 名前の位置に入力（塗り `#0A0A0A`、罫線 `#FF4A1C`、角丸 3、高 20、x 60〜右 −12）。`Enter` 確定、`Esc` 取消。空文字は元に戻す |
| nested（Group） | インデント 16 px / 階層（最大 2 階層）。縦ガイド線（罫線 `default`、x = 12 + 16 × 階層）。**Group は v1 で任意**。実装しない場合もこの仕様に反しない |

- 並び順は **前面が上**（Layers パネルは配列の逆順）。Background は最下部に固定（並べ替え・削除・非表示不可。ロック）。
- クリック = 選択、`⇧` クリック = 範囲、`⌘` クリック = 追加 / 解除。ダブルクリック = 名前変更。ドラッグ = 並べ替え（8 px 動かすまで開始しない）。選択はビューポートと双方向に同期（ビューポートで選ぶと該当行が表示範囲に自動スクロール）。

### 4.15 Stepper（整数用）

高 24、幅 96。`−` ボタン（左 24 × 24）+ 値（中央、mono 11 `t1`）+ `+` ボタン（右 24 × 24）。塗り・罫線は NumberField と同じ。ボタン間に 1 px の罫線（subtle）。長押しで連続（400 ms 後に 80 ms 間隔）。Motion の **Cycles**（整数）で使う。

### 4.16 Tool bar / Help / Zoom（フローティング）

- ツールバー 144 × 32（`raised`、角丸 8、罫線、`shadow-float`）。内側 4 パディング。アイコンボタン 24 × 24 を 28 ピッチで **Move / Rotate / Scale**（選択はアクセント版）→ 区切り（罫線 16 px 高、+8）→ **Snap**（磁石、ON でアクセント版）→ **Grid**（ON で `selected`）。
- Help は直径 24 の円（`raised` + 罫線、アイコン 16 `t2`）。クリックで `?` オーバーレイ（§8.2）。
- 影は `shadow-float`。ホバーで 100 ms、背景が white α0.05 加算。

### 4.17 スクロールバー

オーバーレイ型。幅 8（トラックなし）、サム white α0.16、hover α0.32、角丸 4、右端から 2 px。スクロール中と hover 時だけ表示（スクロール停止 800 ms 後にフェード 160 ms）。矢印ボタンなし。

### 4.18 状態表記の凡例（コンポーネントシート）

`mockups/04-components.svg` が全コンポーネント × 全状態の正。Button の列見出し "on" は `selected`、行 `danger` と `icon` を含む。Select は `open` のメニューを実寸で描いている（幅だけシートの都合で 68 に縮小）。シートの Toast 幅は 296（既定 320、最小 280 のうち最小側に近い値で描画）。

---

## 5. アイコン

**描画規則**（`mockups/06-icons.svg` に作図ガイドあり）

| 項目 | 値 |
|---|---|
| グリッド | 16 × 16。ライブエリア 12 × 12（上下左右 2 px の余白） |
| 線 | 1.25 px、`stroke-linecap: round`、`stroke-linejoin: round`、塗りなし（点は長さ 0.01 の線で表す） |
| 角丸 | 箱は r 1.5、線の端は丸め |
| 色 | `currentColor`。default `t2`（`#A8A8A8`）→ hover / active `t1`（`#EDEDED`）→ 選択（アクセント版）`#FF4A1C` → disabled `#4A4A4A` |
| サイズ | 16（標準）、12（LayerRow の種別、Timeline のレーン）。20 は使わない（`--size-icon-lg` は予備） |
| クリック領域 | 24 × 24、アイコン中央 |

**配布**: `spec/icons.svg`（スプライト）。`<svg><use href="#icon-eye"/></svg>` の形で使い、`<symbol id="icon-{name}" viewBox="0 0 16 16">`、線はシンボル内で `stroke="currentColor" stroke-width="1.25"` 指定済み。**拡大して使うときは線幅も比例して太くなる**ので、12 px で使う場合は `stroke-width` を `1.25 × 16/12` に上書きする（エンジンの実装では `vector-effect` を使わない）。

| name | 用途 | name | 用途 |
|---|---|---|---|
| `plus` | Add layer（Layers ヘッダー）、メニュー項目 "Blank canvas" | `download` | Download |
| `minus` | Stepper の減算 | `folder` | Open project / File |
| `close` | ダイアログ・トーストを閉じる | `text` | Text 種別 |
| `check` | メニューの選択済み、完了 | `shape` | Shape 種別 |
| `chevron-down` | Select / セクション展開 | `image` | Image 種別 / ドロップ |
| `chevron-up` | Select open | `marks` | Marks 種別 |
| `chevron-right` | サブメニュー / セクション折りたたみ | `object3d` | 3D Object 種別 |
| `chevron-left` | 予備（ページ送り） | `type3d` | 3D Type 種別 |
| `eye` | 表示 | `background` | Background 種別 |
| `eye-off` | 非表示（常時表示） | `view-2d` | View: 2D |
| `lock` | ロック（常時表示） | `view-explode` | View: Explode / Depth レーン |
| `unlock` | ロック解除（hover で表示） | `view-orbit` | View: Orbit |
| `grip` | ドラッグハンドル | `camera` | Camera（Select 先頭、レーン） |
| `undo` | Undo | `sun` | Light（環境ライティング） |
| `redo` | Redo | `eyedropper` | スポイト |
| `play` | 再生 | `more` | その他（Inspector ヘッダー） |
| `pause` | 停止 | `reset` | リセット |
| `skip-back` | 先頭へ | `link` | 比率固定 / 連動 |
| `loop` | ループ（Export の loops forever 等） | `arrow-up` | 前面へ |
| `duplicate` | Duplicate | `arrow-down` | 背面へ |
| `trash` | Delete | `warning` | 警告トースト / 警告行 |
| `move` | Move ツール | `error` | エラートースト / エラー帯 |
| `rotate` | Rotate ツール | `info` | 情報トースト |
| `scale` | Scale ツール | `success` | 成功トースト / 完了 |
| `snap` | Snap トグル | `grid` | Grid トグル |
| `help` | Help `?` | `sliders` | パラメータ（Inspector 小見出し等） |
| `settings` | 設定（汎用） | `keyboard` | ショートカット一覧 |
| `export` | Export ボタン |  | |

---

## 6. パネル

### 6.1 TopBar（48）

背景 `panel`、下に 1 px 罫線。左から:

| 要素 | 位置 / 寸法 | 仕様 |
|---|---|---|
| ロゴマーク | (16, 16)、16 × 16 | 3 本のバー（積層）。上から `#FF4A1C` / `#EDEDED` α0.9 / `#EDEDED` α0.45、高 3、幅 11 / 11 / 10、下の段ほど 2 px ずつ右へずれる、角丸 0.8 |
| ワードマーク | (40, ベースライン 28.5) | "STRATA" 11/600、字間 0.24em、`t1` |
| 区切り | x 112、高 16（y 16〜32） | 罫線 `default` |
| File ボタン | (124, 12)、44 × 24 | ghost + chevron-down。メニュー: New… `⌘N` / Open project… `⌘O` / Save project `⌘S` / — / Export… `⌘E` / — / Templates ▸（3 件）/ Keyboard shortcuts `?` |
| プロジェクト名 | ウィンドウ中央（x 720、ベースライン 27.5） | 12/500 `t1`、中央揃え。クリックで名前変更（インライン入力）。最大幅 320、超過は末尾を `…` |
| 保存状態 | 名前の右 10 px | mono 10 `t3`。`Saved` / `Saving…`（800 ms デバウンス）/ `Save failed`（`#F2486B`、ツールチップ "Browser storage is full." 等） |
| Undo / Redo | (1256, 12) / (1284, 12)、24 × 24 | icon ボタン。履歴が空のとき disabled |
| 区切り | x 1316、高 16 | |
| **Export** | (1328, 8)、96 × 32 | primary（高 32、12/500）+ export アイコン。右端から 16 |

### 6.2 Layers パネル（272 × 852）

- **ヘッダー**（40）: "Layers" 12/600 が左 16、件数 mono 10 `t3` が 8 px 右。右に icon ボタン 3 つ（右端から 8、24 px ピッチ）: `+` Add layer（メニュー §4.10）/ Duplicate / Delete。下に 1 px 罫線。
- **リスト**: ヘッダーの下 4 px から、LayerRow（48、x 8、幅 256）を隙間なく積む。縦スクロール。選択されたレイヤーがビューポートで選ばれたとき自動で表示範囲に入れる。
- **Canvas セクション**（下端固定、高 152。折りたたみ時 32）: 上に罫線。ヘッダー（chevron + overline "Canvas"）→ 行ピッチ 28（開始 y +36）。ラベル幅 56（x 16）、フィールド x 72。

| 行 | コントロール | 仕様 |
|---|---|---|
| Ratio | Segmented（4:5 / 1:1 / 9:16 / 16:9 / 3:4、mono 10、幅 34 / 34 / 36 / 38 / 34） | 選択すると下表のサイズへ（比率変更時は**長辺を維持しない**。基準サイズを使う）。Background レイヤーは枠に追従。他レイヤーの位置・サイズは変えない |
| Size | NumberField W（76）+ link icon ボタン（24、既定で selected）+ NumberField H（76） | link = 比率固定。範囲 64〜4096、整数。比率プリセットと一致しないサイズにすると Ratio は mixed（選択なし） |
| Color | ColorField（幅 184） | Background レイヤーの色と連動（どちらを変えても同じ値） |
| Light | Select（幅 108、先頭に sun アイコン）+ NumberField "I"（幅 72、0〜2、刻み 0.1、既定 1.0） | 環境ライティングのプリセット: **Studio / Sunset / Night**（手続き生成、ネットワーク不要）。Intensity = 反射・屈折の環境の明るさ |

Ratio の基準サイズ: 4:5 = 1080 × 1350 / 1:1 = 1080 × 1080 / 9:16 = 1080 × 1920 / 16:9 = 1920 × 1080 / 3:4 = 1080 × 1440。

### 6.3 Inspector（304 × 852）

- **ヘッダー**（56）: 種別タイル 32 × 32（塗り white α0.05、罫線 subtle、角丸 4、種別アイコン 16 `t1`）が (16, 12)、名前 12/600 が x 60 ベースライン +26、`種別 · サブ種別`（overline）が x 60 +41（例 `3D OBJECT · TORUS`、`TEXT · 460 × 846`）。右に more（`⋯`）icon ボタン（右端 −8、24）。下に 1 px 罫線。
- **セクション**: ヘッダー高 32（chevron 16 + overline）、上に subtle 罫線。本体は +36 から行ピッチ 28。**ラベル x = 16、フィールド x = 64、フィールド幅 224**（3 つ並びは各 72、間隔 4）。セクション間は罫線のみ（余白 4 を下に足す）。
- ラベルは 11/400 `t2`（最大 6 文字: Pos, Rot, Scale, Order, Opacity, Blend, Weight, Space, Align, Color, Preset, Amp, Cycles, Phase, Axis, Tint, Trans, IOR, Thick, Rough, Dispers）。**略称の一覧は固定**（変えない）。
- **複数選択**: 値が異なるフィールドは mixed（`—`）。種別が混在する場合は共通セクション（Transform / Depth / Appearance）だけを出す。
- **何も選択していない**: Scene Inspector（§6.3.8）。

#### 6.3.1 共通セクション

| セクション | フィールド | 範囲・既定 |
|---|---|---|
| **Transform**（右に link トグル: 拡縮比固定、既定 ON） | Pos X Y Z（px、刻み 1）/ Rot X Y Z（°、刻み 1、範囲 −360〜360 を超えて入力可、表示は ±180 に正規化しない）/ Scale X Y Z（刻み 0.01、既定 1。2D レイヤーは Z を無効） | 2D レイヤーの Pos は X, Y のみ（Z は Depth セクション）。3D オブジェクトは 3 軸すべて |
| **Depth** | `Z` NumberField（72、px）+ 双極スライダー（−200〜+200）/ `Order` 読み出し `4 / 12`（並び順 / 総数）+ 右端に `Z 135 px`（mono 10 `t3`、**実効 Z** = 並び順 × Depth × 分解係数 + Z） | 数値は範囲外入力可（−1000〜1000）。スライダーは ±200 |
| **Appearance**（既定で折りたたみ） | Opacity（スライダー + NumberField %、0〜100、既定 100）/ Blend（Select: Normal, Multiply, Screen, Add） | 3D オブジェクトの Opacity は材質の不透明度に乗算 |

#### 6.3.2 Text

Text（テキストエリア、56 高、`ctl`、複数行）/ Font（Select。Inter, JetBrains Mono, Hiragino Sans, Noto Sans JP, Yu Gothic, + システムフォントの一覧）/ Weight（Select 108、`900 Black` 形式）+ Size（NumberField "Aa"、112、px）/ Space（2 つ: `Tr` = 字間 em 値 0.00〜、`Ld` = 行間 倍率 0.92）/ Align（Segmented L / C / R、各 36）/ Color。

#### 6.3.3 Shape

Kind 別に出す: Rectangle（Size W/H、Radius）/ Ellipse（Size W/H）/ Line（Length、Angle）/ Polygon（Sides 3〜12）/ Star（Points 3〜12、Inner 10〜95 %）。共通: Fill（Color + トグル）/ Stroke（Color + Weight px 0〜64 + Position: Inside / Center / Outside）。

#### 6.3.4 Image

Source 行（サムネイル 32 + ファイル名 + "Replace…" ghost ボタン）/ Fit（Select: Cover, Contain, Stretch）/ **Relief**（Should）: Depth map 行（"Add depth map…" / "Estimate from luminance" トグル）+ Relief スライダー（0〜120 px、既定 0）。Should の機能が未実装の場合、Relief 行は出さない（空欄にしない）。

#### 6.3.5 Marks（サブ種別ごと）

| サブ種別 | フィールド |
|---|---|
| grid | Style（Lines / Dots / Hatch）/ Spacing px / Weight px / Color。Hatch のとき Angle ° / Pitch px |
| crosshair | Style（Cross / Cross + ticks / Circle + ticks）/ Gap px / Weight / Color / Tick every ° |
| ruler | Orientation（H / V）/ Minor step / Major step / Numerals（トグル）/ Weight / Color |
| registration | Ring radius / Arcs（本数、半径、スパン°）/ Weight / Color / Center tick |
| barcode | Seed（整数）/ Bars height / Label（テキスト）/ Color |
| cornerFrame | Arm px / Weight / Color |
| label | Text / Font / Size / Tracking / Color（Text と同じ小型版） |

#### 6.3.6 3D Object / 3D Type と Material

**3D Object** は種別セクションに形状パラメータ: Sphere = Diameter / Torus = Major radius, Tube radius / Box = W, H, D, Bevel / Prism = Length, Edge / Cylinder = Radius, Height / Capsule = Radius, Length / Ring = Outer, Inner, Depth。**3D Type**: Text（1 行）/ Typeface（Select。バンドルしたタイプフェース）/ Size px / Extrude px / Bevel px / Slices（1〜12）/ Slice gap px / **Slice offsets**（Pattern Select: None, Zigzag, Custom + Amount px。Custom のとき幅 224 × 高 48 の棒グラフ — 各棒を縦ドラッグで ±60 px を設定、中心線がゼロ）。

**Material** セクション: 上にプリセットタイル 5 つ（48 × 48、間隔 8 = 計 272、角丸 4、塗り `#0A0A0A`、中央に直径 28 の球プレビュー、下 14 px に 10 px のラベル）。選択タイルは罫線 `#FF4A1C` 1.5 px、ラベル `t1` / 500。続いてプリセット別パラメータ:

| プリセット | パラメータ（範囲、既定） |
|---|---|
| **Glass** | Tint 色（`#FFFFFF`）/ Trans 0〜1 刻み 0.01（1.00）/ IOR 1.00〜2.50 刻み 0.01（1.50）/ Thick 0〜400 px（120）/ Rough 0〜1（0.04）/ Dispers 0〜1（0.40） |
| **Chrome** | Color（`#D8D8D8`）/ Rough 0〜1（0.08）/ Env 0〜3 刻み 0.1（1.2） |
| **Matte** | Color（`#8C8C8C`）/ Rough 0〜1（0.80） |
| **Emissive** | Color（`#FF4A1C`）/ Intensity 0〜10 刻み 0.1（2.0） |
| **Clay** | Color（`#C9A892`）/ Grain 0〜1（0.30） |

プリセット切替で、共通パラメータ（Color / Rough）は**値を保持**し、固有パラメータは既定値に戻る。

#### 6.3.7 Motion セクション

ヘッダー右に `LOOP 3.0 S`（overline 風の mono 10 `t3`）。行: Preset（Select、先頭に波形グリフ 16 × 16）/ Amp（スライダー + NumberField + 単位）/ Cycles（Stepper 96 + `per loop · integer`）/ Phase（スライダー 0〜1 + 数値 0.00）/ Axis（Segmented X / Y / Z 各 40）/ **波形プレビュー**（幅 272 × 高 36、角丸 4、塗り `#0A0A0A`、罫線 subtle。ループ 1 周分の関数曲線を 1.5 px アクセントで描き、タイムライン時刻と同期した縦線 white α0.6 1 px を重ねる）。仕様は §9。

#### 6.3.8 Scene Inspector（何も選択していないとき）

ヘッダー: タイル（camera アイコン）+ "Scene" + overline `1080 × 1350 · 3.0 S`。セクション:

| セクション | フィールド |
|---|---|
| **Camera** | Motion（Select: Static, Orbit Swing, Dolly Breathe, Parallax Drift）/ Amount（スライダー + 数値 + 単位。Static では無効）/ Cycles（Stepper、1〜8） |
| **Explode** | Depth（スライダー 0〜240 + 数値 px。ViewControl と同じ値）/ Breathing Amp（0〜120 px、既定 0）/ Breathing Cycles（Stepper 1〜8） |
| **Loop** | Duration（NumberField 72、s、1.0〜10.0、刻み 0.1）/ FPS（Segmented 12 / 15 / 24 / 30）/ 読み出し `45 frames · seamless` |

### 6.4 Timeline（既定 168、864 幅）

- **ヘッダー**（40、下に罫線）: skip-back icon（x +8、24）/ 再生ボタン（x +36、24 × 24、塗り white α0.10、play ⇄ pause アイコン 16 `t1`）/ 時刻 `0:01.20`（mono 12 `t1`、x +72）+ ` / 0:03.00`（`t3`）+ フレーム `F 18/45`（mono 10 `t3`。**0 始まりの番号 / 総フレーム数**）。右寄せの群（右端から 12）: `LOOP` ラベル + NumberField（72、`s`）→ `FPS` ラベル + Segmented（12 / 15 / 24 / 30、各 30）→ カメラ Select（幅 148、camera アイコン + 名前）。
- **ルーラー**（24）: ラベル列（幅 200）に `LOOP 3.0 S · 45 F`（overline `t3`、x +16）。目盛り領域（x +200 〜 右 −8）に 0.1 s ごとの小目盛り（高 4）と 0.5 s ごとの大目盛り（高 8 + 数字 mono 10 `t3`）。目盛り白 α0.28。背景 `#FF4A1C` α0.08 が**ループ区間**（全体）。区間の両端に 2 px × 24 のアクセント縁。右縁をドラッグすると Duration を変更（0.1 s にスナップ、1.0〜10.0）。
- **レーン**（各 24、下に subtle 罫線）: 先頭は **Camera**（camera アイコン）、次に **Depth**（Explode 呼吸、view-explode アイコン）、以降は**モーションを持つレイヤー**を前面順に。ラベル列（200）: 種別アイコン 12（x +16）+ 名前（x +34、11/400 `t2`、選択中 `t1`）+ 右寄せ（列の右 −8）に `Float 10 px`（mono 10 `t3`）。右の領域に**波形**（1.25 px、`#A8A8A8` α0.8、選択レーンは `#FF4A1C`、振幅 ±6 px）。選択レーンは背景 orange α0.08。クリックでレイヤー選択。**波形を水平ドラッグ = Phase の変更**（0.01 刻み、`⇧` で 0.05）。ラベル列と目盛り領域の間に縦罫線 subtle。
- **プレイヘッド**: 1 px、`#FF4A1C`、ルーラー上端から下端まで。ルーラーに 10 × 13 の五角形のヘッド（アクセント）。時刻はフレームにスナップ（`i / fps`）。**スクラブ**: ルーラーのクリックでジャンプ、ドラッグで連続。`←` `→` = 1 フレーム、`⇧` で 10 フレーム、`Home` で先頭。再生は常にループ（末尾 → 先頭）。
- **空状態**: モーションを持つレイヤーがなければレーン領域に "No motion yet. Pick a preset in the Inspector." を中央に（11/400 `t3`）。
- **折りたたみ**（40）: ヘッダーのみ。ルーラーとレーンは隠す。

### 6.5 Add / ドロップ

- `+`（Layers ヘッダー）→ Add メニュー → 項目を選ぶと、**枠の中央、現在の選択レイヤーの直上**に追加して選択状態にする。Text は即座に編集状態（Inspector の Text にフォーカス）。Image… はファイル選択。
- Shape / Marks / 3D の既定サイズ: 枠の短辺の 40 %。3D Object の既定素材は Glass。

---

## 7. 画面と状態

### 7.1 起動 — テンプレート選択（`mockups/05-template-picker.svg`）

- **いつ出すか**: 初回起動、および File > New…（`⌘N`）。2 回目以降の起動は自動保存（localStorage）から直前のプロジェクトをそのまま開く。**Esc** または右上のスキップで、テンプレート 01（Explode Poster）を開く（BRIEF「起動時はいずれかを開いた状態にする」を満たす）。
- 全画面（TopBar なし。簡易ヘッダー 48: ロゴ + ワードマーク左、右に "Open project" ghost ボタン + Help）。コンテンツ幅 1104 を中央（左右 168）に置く。
- 見出しブロック: overline `● NEW PROJECT`（点 6 px アクセント + mono 10 `t2`、y 110）/ 見出し "Start from a template"（28/600、字間 −0.01em、ベースライン y 150）/ 説明 12/400 `t2`（y 178）。右端に mono 10 `t3` の `TPL 01–03 / 8 PX GRID` と小さな十字（装飾はこれだけ）。
- **カード**（3 枚、幅 352 × 高 464、間隔 24、y 208）: 上にプレビューのウェル（352 × 368、`#0F0F0F`、角丸 8、作品をアスペクト維持で最大 304 × 320 に収める、作品の外周に white α0.14 の 1 px 罫線、四隅にウェルの内側 12 px の L 字マーク 8 px / 白 α0.18）。下にメタ（高 96、上に subtle 罫線）: `01`（mono 10 `t3`）+ 名前（14/600）+ 右端に `4:5 · 1080 × 1350`（mono 10 `t3`）/ 説明 11/400 `t2`（y +52）/ `Loop 3.0 s · 15 fps`（mono 10 `t3`、y +76）。
- カードの状態: default = 罫線 `default` + コーナーマーク α0.18 / **hover** = 罫線 `strong`、コーナーマーク α0.45、プレビュー上端左に `● PLAYING`（黒 α0.7 のチップ）、**作品がループ再生**、メタ右下に primary ボタン "Use template"（120 × 24）+ kbd チップ（`1` `2` `3`）/ focus-visible = リング / active = 塗り white α0.04 を重ねる。クリックまたは `Enter` / `1`〜`3` で開く。
- **Blank canvas 行**（y 696、1104 × 64、罫線 `default`、角丸 8）: plus アイコン + "Blank canvas" 12/500 + 説明 11/400 `t2`。右に Ratio の Segmented と "Create"（secondary、96 × 24）。
- **ドロップゾーン**（y 776、1104 × 56、破線 white α0.16 1 px、角丸 8）: image アイコン + "Drop an image or a .strata project anywhere to begin"（11/400 `t3`）。ファイルをウィンドウ上にドラッグすると破線が `#FF4A1C` に、塗り orange α0.06 になる。
- フッター: 左に `Runs entirely in your browser. Nothing is uploaded.`（mono 10 `t3`）、右に kbd チップ付きヒント（`1 2 3` template / `↵` open / `B` blank / `?` shortcuts）。

### 7.2 編集（`mockups/01-editor-explode.svg`, `02-editor-2d.svg`）

§2〜§6 が編集画面そのもの。補足:

- **ホバー**: ビューポート上のレイヤーにポインタが乗ると、白 α0.72 のアウトライン + Layers の対応行が hover 状態（双方向）。
- **選択**: クリックで選択（最前面のロックされていないレイヤーを拾う。3D オブジェクトは透過部分でもジオメトリのシルエットで拾う）。Layers の行クリックでも同じ。何もない所をクリックで選択解除。
- **ドラッグ移動**: 移動ツール（既定）では、**軸ギズモのハンドル以外をドラッグしても、画面平行（XY）で移動**する。Z は軸ハンドルか Depth フィールドで。

### 7.3 画像のドラッグ & ドロップ

- ファイル（PNG / JPG）をウィンドウに入れた瞬間（`dragenter`）: **ビューポート全体**に 2 px の破線枠（内側 8 px、`#FF4A1C`、破線 6 / 4）+ 塗り orange α0.06。中央に "Drop to add an image layer"（14/600 `t1`）と "PNG or JPG, up to 20 MB. Added above the selected layer."（11/400 `t2`）。**Layers パネルは通常表示のまま**（そこにドロップしても追加される）。
- Image レイヤー上にドロップ（Layers の Image 行、または Inspector の Source 行）: その行 / 行がハイライト（罫線 `#FF4A1C`）され、"Replace image" として差し替える。**深度マップ**はファイル名に `depth` を含むなどの推測はせず、Inspector の "Add depth map…" にドロップしたものだけを扱う。
- 追加後: 枠の短辺の 80 % に収まるサイズ（contain）、中央、選択状態。トースト info "Added logo.png" 4 s。デコード中は行のサムネイル位置に直径 16 の回転スピナー（accent 1.5 px の 3/4 弧、800 ms linear 回転）と名前 `Loading…`（`t3`）。
- 対応外 / 超過: error トースト "Unsupported file. Use a PNG or JPG." / "File is too large. Maximum 20 MB."。

### 7.4 Export ダイアログ（`mockups/03-export-gif.svg`）

Modal lg（880 × 648、画面中央 (280, 126)）。開くときに再生を一時停止（閉じたら元に戻す）。ヘッダー 56（"Export" 14/600 + `プロジェクト名 · キャンバス寸法`（mono 10 `t3`）+ close）→ タブ 40（GIF / PNG / WebM `BETA`）→ 本体 480 → フッター 72。

**本体** = 左ペイン 384（塗り `#0A0A0A`、右に罫線）+ 右ペイン 496（余白 24）。

- **左ペイン（プレビュー）**: 336 × 420 のウェル（x +24、y +24）に、**枠内の内容**をアスペクト維持で収めて表示（エディタの補助表示なし）。下 18 px に mono 10 `t3`: `800 × 1000 px · 45 frames · 3.00 s · 15 fps`。状態: idle = 出力をリアルタイムでループ再生 / rendering = **直近にレンダリングしたフレーム**を表示し、左上に黒 α0.7 のチップ `● FRAME 28 / 45`（点はアクセント、mono 10/500）/ complete = 完成した GIF をループ再生。
- **右ペイン（設定）**（ラベル幅 112、コントロールは x +112）。行ピッチ 36:

| 行 | コントロール | 既定 |
|---|---|---|
| File name | テキスト入力（幅 336、高 24）+ 右端に `.gif`（mono 11、固定） | プロジェクト名のスラッグ |
| Size | Segmented 480 / 640 / 800 / 1080（各 52、mono）+ 右に `→ 800 × 1000`（mono 10 `t3`）。**幅の指定**、高さはキャンバス比から | 800 |
| FPS | Segmented 12 / 15 / 24 / 30 | プロジェクトの fps |
| Duration | NumberField（96、`s`）+ link アイコン + `Linked to timeline · 45 frames`（mono 10 `t3`） | プロジェクトのループ尺（ここで変えるとプロジェクトも変わる） |
| Colors | Slider（幅 264）+ NumberField 64（間 8）。範囲 16〜256 | 128 |
| Palette | Segmented Global / Per frame（72 / 84） | Global |
| Dither | Select（幅 176）: None / Bayer 4×4 / Floyd–Steinberg | Floyd–Steinberg |
| Quality | Toggle + "Render at 2×, then downscale" | ON |
| — | 罫線、`ESTIMATED`（overline）+ 右揃え `≈ 4.2 MB · loops forever`（mono 11 `t2`） | |

  推定サイズが 15 MB を超えたら、`ESTIMATED` 行の右が `#F2B84B`、直下に warning アイコン + "Large file. Try a smaller size or fewer colors."（11/400）。
- **フッター**: idle = 左に `Exports the area inside the finder frame. Editor guides are not included.`（mono 10 `t3`）、右に Cancel（secondary、32 高）+ **Export GIF**（primary、32 高）。

| 状態 | 右ペイン | フッター |
|---|---|---|
| **idle** | 設定を編集可 | 上記 |
| **rendering**（モックアップ） | 設定を**すべて無効**（`disabled`）+ 上に帯（塗り white α0.04、lock アイコン + "Settings are locked while rendering."） | 左: "Rendering frames"（11/500）+ 右揃え `28 / 45 · 62%`（mono 11）→ ProgressBar（幅 560）→ 段階チップ `● 1 RENDER  ○ 2 QUANTIZE  ○ 3 ENCODE`（mono 10。現在の段階は `t1` + アクセント点、他は `t3` の輪）+ 右端 `~9 s left`。右: Download（primary、無効）+ **Cancel**（secondary） |
| quantize | 同上 | 見出し "Building palette"、ProgressBar は indeterminate、段階 2 を強調 |
| encode | 同上 | 見出し "Encoding GIF"、フレーム単位の ProgressBar |
| **complete** | 設定を再び有効に。上に success の帯（塗り green α0.12、check アイコン + "Seamless loop. The last frame leads back to the first."） | 左: success アイコン + "Export complete"（12/500）+ `4.1 MB · 800 × 1000 · 45 frames`（mono 11 `t2`）。右: Close（secondary）+ **Download .gif**（primary、download アイコン）。ProgressBar は green で 100 % |
| **error** | 設定を有効に。上に danger の帯（塗り red α0.12、error アイコン + "Export failed. Try again, or lower the size." + 詳細 mono 10 `t3` + "Copy details" ghost） | ProgressBar は止まった位置で `#F2486B`。左: "Stopped at frame 28 / 45"。右: Close + **Retry**（primary） |
| cancel | Cancel を押すと**確認なしで中止**し idle に戻す。info トースト "Export canceled." | |

- **PNG タブ**: Scale（Segmented 1× / 2× / 3×、右に `→ 1080 × 1350`）/ Frame（Select: Current frame (F 18) / First frame (F 0)）/ Transparent background（Toggle、既定 OFF。ON で Background レイヤーを除外）。フッター: **Export PNG**。進行は indeterminate バー（通常 1 s 未満）。
- **WebM タブ（Should）**: Size / FPS / Duration（連動）/ Quality（Low / Medium / High）。注記 "Recorded in real time. Keep this tab open."（mono 10 `t3`）。MediaRecorder 非対応ブラウザではタブを `disabled` にし、ツールチップ "Not supported in this browser."。
- 書き出すフレーム数は `N = round(duration × fps)`。フレーム `i` の時刻は `i / N`（周期位相）。**最終フレームは位相 `(N−1)/N`**であり、先頭フレーム（位相 0）と重複しない。ダイアログ内でこの規則に触れる文言は上記の success 帯だけ。

### 7.5 空状態

| 場所 | 表示 |
|---|---|
| Layers（Background のみ） | Background の行の下に、リスト領域の中央寄せで: plus アイコン 16 `t3` / "No layers yet" 12/500 `t2` / "Add one with +, or drop an image." 11/400 `t3`。 |
| ビューポート（Background のみ） | 枠の中央に十字（長さ 24、white α0.32）+ その下 12 px に "Add a layer to begin"（mono 10 `t3`）。 |
| Inspector | Scene Inspector（§6.3.8） |
| Timeline | §6.4 の空状態 |
| Export | レイヤーがない場合でも書き出し可（Background のみの画像） |

### 7.6 ロック状態

- Layers の行: lock アイコン常時表示。ビューポートでは**クリックが通り抜ける**（ホバー・選択なし）。Layers の行から選択はできる。
- 選択した場合の Inspector: 全コントロールを `disabled`、ヘッダー直下に帯（塗り white α0.04、lock アイコン + "This layer is locked. Unlock it to edit."、右に ghost ボタン "Unlock"）。Motion の波形プレビューは閲覧のみ。
- Background: 初期でロック。Inspector は Color だけ `Linked to Canvas Color` の注記付きで表示（編集は Canvas セクション）。**削除・並べ替え・非表示は不可**（メニュー項目は無効、ツールチップ "Background can't be moved or deleted."）。

### 7.7 読み込み中

- **起動時**（フォント・レンダラー初期化）: 全画面 `#0A0A0A`。中央にロゴマーク 32 px + その下 16 px に "STRATA"（ワードマーク）+ その下 24 px に幅 160 の ProgressBar（indeterminate）+ 8 px 下に mono 10 `t3` "Preparing renderer…"。300 ms 未満なら表示しない（ちらつき防止）。上限 5 s で error 画面（"Couldn't start the renderer." + "WebGL is required." + Retry）。
- **画像デコード / 3D タイプフェース読み込み**: 対象行のサムネイルにスピナー（§7.3）。ビューポートのレイヤーは非表示（読み込み後にフェード 160 ms）。
- **Export のプレビュー準備**: プレビューウェルに indeterminate バー（幅 120）+ "Preparing preview…"（mono 10 `t3`）。

---

## 8. キーボードショートカット

macOS は `⌘ ⇧ ⌥ ⌃`、その他は `Ctrl Shift Alt` を使う（表示は OS で切り替える。以下は macOS 表記で `⌘` = `Ctrl`）。入力中（テキスト・数値フィールド）は単独キーのショートカットを無効にする。

| 分類 | キー | 動作 |
|---|---|---|
| **ツール** | `W` / `E` / `R` | Move / Rotate / Scale |
| | `G` | スナップ ON/OFF |
| | `⇧G` | ワークスペースグリッドの表示 ON/OFF |
| **ビュー** | `1` / `2` / `3` | 2D / Explode / Orbit（600 ms 補間） |
| | `0` | Zoom を Fit に |
| | `Space` + ドラッグ | パン（再生の Space とは、**ドラッグを伴う場合のみパン**。キー単独は再生） |
| | ホイール / `⌥` + ホイール | ズーム / ドリー |
| | `F` | 選択を画面中央に（Orbit のみ） |
| **レイヤー** | `⌘D` | 複製（+ 16, −16 px ずらす） |
| | `Del` / `⌫` | 削除（Background は不可） |
| | `H` | 表示 / 非表示 |
| | `L` | ロック / 解除 |
| | `]` / `[` | 前面へ / 背面へ（1 段） |
| | `⌘]` / `⌘[` | 最前面へ / 最背面へ（Background の直上） |
| | `F2` | 名前変更 |
| | `⌘A` | すべて選択 |
| | `Tab` / `⇧Tab` | 次 / 前のレイヤーを選択 |
| | `←→↑↓` | 1 px 移動（`⇧` で 10 px）。`⌥↑` / `⌥↓` で Z ±1（`⇧` で ±10） |
| | `⌘C` / `⌘V` | コピー / ペースト（+ 16 px ずらす） |
| | `Esc` | 選択解除 → もう一度で何もしない。メニュー・ポップオーバー・ドラッグ中は取り消し |
| **再生** | `Space` | 再生 / 停止 |
| | `,` / `.` | 1 フレーム戻る / 進む（`⇧` で 10 フレーム） |
| | `Home` | 先頭へ |
| **ファイル** | `⌘Z` / `⇧⌘Z` | Undo / Redo |
| | `⌘S` | プロジェクトを保存（JSON ダウンロード） |
| | `⌘O` | プロジェクトを開く |
| | `⌘E` | Export ダイアログ |
| | `⌘N` | New…（テンプレート選択） |
| | `⌘I` | 画像を追加 |
| **ヘルプ** | `?` | ショートカット一覧 |

### 8.1 競合と優先順位

`Esc` は「いま開いているもの → ドラッグ → 選択」の順に 1 つだけ処理する。ブラウザ予約（`⌘W` `⌘T` `⌘R` 等）は奪わない。`⌘S` `⌘O` `⌘D` `⌘E` `⌘N` は `preventDefault`。

### 8.2 `?` オーバーレイ

Modal md（560 幅、高さは内容、最大 `100vh − 48`）。ヘッダー "Keyboard shortcuts" + close。本体 2 カラム（各 248、間隔 24、余白 24）。グループ見出しは overline `t3`（高 24）、行ピッチ 28: 左にラベル 11/400 `t1`、右にキー群（kbd チップ: 高 16、角丸 3、塗り white α0.10、mono 10 `t2`、チップ間 4）。左カラム: Tools / View / Playback。右カラム: Layers / File / General。`?` または `Esc` で閉じる。

---

## 9. モーションプリセットの UI 契約

位相 `u = cycles × τ + phase`、`τ = t / duration ∈ [0,1)`。**関数は `u` だけに依存し、`cycles` は整数**なので、`τ = 0` と `τ = 1` で同じ値になる（継ぎ目なし）。以下は **UI の範囲・既定値・単位**の取り決めで、関数の厳密な定義（イージング等）はエンジン側が持つ。式は参考。

| UI 名（key） | 動き | 単位 | Amp 既定 / 範囲 | Axis | 式（参考） | 備考 |
|---|---|---|---|---|---|---|
| None（`none`） | なし | — | — | — | — | |
| Float（`float`） | 軸方向に往復 | px | 10 / 0〜400 | X Y Z（既定 Y） | `Δ = amp · sin 2πu` | |
| Spin（`spin`） | 軸まわりに回転 | **turn（整数）** | 1 / −4〜4 | X Y Z（既定 Y。2D 平面は Z） | `θ = 360° · amp · frac(u)` | 整数回転なので継ぎ目なし。符号 = 向き |
| Sway（`sway`） | 軸まわりに振る | ° | 8 / 0〜90 | X Y Z（既定 Z） | `θ = amp · sin 2πu` | |
| Pulse（`pulse`） | 一様拡縮 | % | 6 / 0〜50 | **無視**（無効表示） | `s = 1 + amp/100 · sin 2πu` | |
| Orbit（`orbit`） | 軸に垂直な面で円運動 | px（半径） | 24 / 0〜400 | X Y Z（法線軸。既定 Z = XY 面） | `(a, b) = amp · (cos 2πu, sin 2πu)` | |
| Drift（`drift`） | 軸方向にゆっくり往復（両端で止まる） | px | 24 / 0〜800 | X Y Z（既定 X） | `Δ = amp · (2·smootherstep(tri u) − 1)`、`tri u = 1 − |2·frac(u) − 1|` | Float より遅く見える。端で停止 |
| Wave（`wave`） | **要素ごとに位相をずらした波** | px | 20 / 0〜200 | X Y Z（Text 既定 Y、3D Type 既定 X） | 要素 `k`（全 `K`）: `Δₖ = amp · sin 2π(u − k/K)` | Text = 字ごと / 3D Type = スライスごと。要素が 1 つのレイヤーは Float と同じ |
| Blink（`blink`） | 不透明度の明滅 | % | 70 / 0〜100 | **無視** | `α = 1 − amp/100 · (1 − clamp(3·sin 2πu, −1, 1)) / 2` | 谷は `1 − amp%` まで下がる。端は急（ほぼ矩形波） |
| Depth Breathing（`depthBreathing`） | **Z だけ**往復 | px | 30 / 0〜200 | **Z 固定** | `Δz = amp · sin 2πu` | |

**共通**: Cycles 1〜8（Stepper、整数）、Phase 0.00〜1.00（刻み 0.01、1.00 は 0 に折り返す）。**プリセットを切り替えると Amp は新しい既定値に、Cycles / Phase / Axis は維持**（無視する Axis はグレーアウト + ツールチップ "This preset ignores the axis."）。None を選ぶと Motion の下の行はすべて無効。

**カメラ**（Scene Inspector の Camera、Timeline ヘッダーの Camera Select）:

| UI 名（key） | 動き | 単位 | Amount 既定 / 範囲 | 式（参考） |
|---|---|---|---|---|
| Static（`static`） | 固定 | — | — | — |
| Orbit Swing（`orbitSwing`） | yaw を往復 | ° | 6 / 0〜45 | `yaw = yaw₀ + amount · sin 2πu` |
| Dolly Breathe（`dollyBreathe`） | カメラ距離を往復 | % | 4 / 0〜20 | `D = D₀ · (1 + amount/100 · sin 2πu)` |
| Parallax Drift（`parallaxDrift`） | カメラを横に円弧で動かす | px（z = 0 平面での幅） | 48 / 0〜400 | `(x, y) = (amount · sin 2πu, 0.5·amount · cos 2πu)` |

カメラ位相は固定 0。Cycles は 1〜8 の整数。

**Explode の呼吸**（Depth の周期変動）: `Depth(t) = Depth + amp · sin 2πu`、Amp 0〜120 px（既定 0）、Cycles 1〜8。

**時間分解能**: Timeline の時刻は `i / fps` にスナップ。プレビューは実時間再生（フレーム落ちしても時刻は実時間に追従）。

---

## 10. テンプレートのアートディレクション

3 つとも、**起動時にループが動いていること**を前提とした設計。座標は §0.2（原点 = キャンバス中心、+Y 上、+Z 手前）、単位 px、Layer index 0 = 最背面（Layers パネルは逆順）。位置は**レイヤー中心**。回転は度。語彙はエンジン側の `kind`（background / text / shape / image / marks / object3d / type3d）と `sub`（marks: grid / crosshair / ruler / registration / barcode / cornerFrame / label、object3d: sphere / torus / box / prism / cylinder / capsule / ring）、材質（glass / chrome / matte / emissive / clay）、レイヤーモーション、カメラモーションに合わせている。

**フォントの扱い**: 日本語は `Hiragino Sans` → `Noto Sans JP` → `Yu Gothic`（見出しはウェイト 800〜900）。Latin は Inter、技術表記は JetBrains Mono（いずれもバンドル）。3D Type は Three.js のタイプフェース JSON（`helvetiker_bold`）。

### 10.1 (a) Explode Poster — 参照 `brief/refs/01`

**意図**: 黒の地にオレンジ 1 色。大きな漢字見出し「積層」と、奥にあるガラス球とクロームリング、技術系のマークが、Explode で奥行き方向に分かれる。**UI のアクセントと作品の差し色が同じ色**であることで、道具と作品が同じ言語を話す（選択枠は黒いハローで作品色と分離する）。起動時は **Explode 表示**、カメラが ±6° ゆっくり揺れる。

**シーン**: キャンバス 1080×1350（4:5）、色 `#000000`、環境 Night（強さ 1.0）。ループ 3.0 s @ 15 fps = 45 フレーム。起動時のビュー **Explode**、Depth 80 px、Explode 呼吸 10 px × 1 周期。カメラモーション **orbitSwing** amount 6°。

| 色 | HEX | 用途 |
|---|---|---|
| Black | `#000000` | キャンバス、Background |
| Signal orange | `#FF4A1C` | 見出し、枠、タグ。UI のアクセントと同じ HEX |
| Bone | `#EFEBE3` | ロゴタイプ、バーコード、十字線 |
| Graphite | `#2E2E2E` | グリッド線 |
| Smoke | `#9A9A9A` | 予備（二次テキスト） |

フォント: 漢字・カタカナ: Hiragino Sans → Noto Sans JP → Yu Gothic（ウェイト 800〜900）; ロゴタイプ（Latin）: Inter 900（バンドル）; 技術表記: JetBrains Mono 500（バンドル）。

レイヤー（# 0 = 最背面。Layers パネルは逆順で表示）:

| # | 名前 | kind · sub | 位置 | サイズ | 回転 | Z オフセット | 不透明度 |
|---:|---|---|---|---|---|---:|---:|
| 0 | Background | `background` | (0, 0) | 1080×1350 | — | 0 | 1.0 |
| 1 | Grid | `marks · grid` | (0, 0) | 960×1200 | — | 0 | 1.0 |
| 2 | Corner Frame | `marks · cornerFrame` | (0, 0) | 1008×1278 | — | 0 | 1.0 |
| 3 | Kanji | `text` | (235, -90) | auto ≈460×846 | — | 0 | 1.0 |
| 4 | Crosshair | `marks · crosshair` | (-60, 150) | 600×600 | — | 0 | 0.7 |
| 5 | Glass Sphere | `object3d · sphere` | (-60, 150) | 420×420 | — | 40 | 1.0 |
| 6 | Chrome Ring | `object3d · ring` | (-60, 150) | 540×540 | -72°, 0°, 16° | 60 | 1.0 |
| 7 | Logotype | `text` | (-230, -470) | auto ≈497×121 | — | 0 | 1.0 |
| 8 | Studio Line | `text` | (-297, -588) | auto ≈363×64 | — | 0 | 1.0 |
| 9 | Barcode | `marks · barcode` | (-360, 575) | 240×72 | — | 0 | 1.0 |
| 10 | Tech Block | `text` | (-376, 479) | auto ≈205×72 | — | 0 | 1.0 |
| 11 | Katakana Tag | `text` | (340, 570) | auto ≈266×64 | — | 0 | 1.0 |

プロパティ・材質・モーション:

| # | プロパティ | 材質 | モーション |
|---:|---|---|---|
| 0 | color=#000000 | — | none |
| 1 | style=lines; spacing=80; weight=2; color=#2E2E2E | — | none |
| 2 | arm=56; weight=4; color=#FF4A1C | — | none |
| 3 | text="積\n層"; font=Hiragino Sans; weight=900; size=460; leading=0.92; tracking=0; align=center; color=#FF4A1C | — | float 10 px · Y · cycles 1 · phase 0.00 |
| 4 | style=circle+ticks; radius=260; weight=3; color=#EFEBE3; tick every 15° (short 10), 90° (long 24) | — | sway 8° · Z · cycles 1 · phase 0.00 |
| 5 | diameter=420 | preset=glass, tint=#FFFFFF, transmission=1.0, ior=1.45, thickness=160, roughness=0.03, dispersion=0.35 | float 28 px · Y · cycles 1 · phase 0.25 |
| 6 | outer=540; inner=500; depth=16 | preset=chrome, color=#D8D8D8, roughness=0.08, envIntensity=1.2 | spin 1 turn · Y · cycles 1 · phase 0.00 |
| 7 | text="KŌSŌ"; font=Inter; weight=900; size=168; tracking=-0.02em; align=left; color=#EFEBE3 | — | depthBreathing 30 px · Z · cycles 1 · phase 0.25 |
| 8 | text="CREATIVE TECH STUDIO\nA NEW LAYER OF DEPTH."; font=JetBrains Mono; weight=500; size=24; tracking=0.12em; leading=1.35; align=left; color=#FF4A1C | — | none |
| 9 | seed=7; bars=52px tall; label="STRATA-0001" (mono 11px, below bars); color=#EFEBE3 | — | none |
| 10 | text="LAYERS 12\nDEPTH 080 PX\nLOOP 3.0 S / 15 FPS"; font=JetBrains Mono; weight=500; size=15; tracking=0.10em; leading=1.6; align=left; color=#FF4A1C | — | blink 70% · cycles 3 · phase 0.00 |
| 11 | text="ストラタ"; font=Hiragino Sans; weight=800; size=64; tracking=0.04em; align=center; color=#FF4A1C | — | drift 16 px · X · cycles 1 · phase 0.50 |

**構図メモ**: 見出し「積層」は右寄せ（中心 x +235）で縦に 846 px。ロゴタイプ KŌSŌ は左下、見出しの足元に重ねる（Z 差 4 段 = 320 px で見え方が変わる）。ガラス球とクロームリングは同じ中心（−60, 150）、リングは X 軸方向に −72° 倒し（斜めに見える）Y 軸でゆっくり回転する。十字線の円は球の背後に置き、屈折で歪んで見えるようにする。

### 10.2 (b) Glass Calibration Chart — 参照 `brief/refs/06`

**意図**: クリームの地に製図の方眼・十字線・目盛・型番。余白が広く、ガラスの立体（プリズム、球、トーラス）が屈折とコースティクスで主役になる。起動時は **2D 表示**（図面として読める状態）。カメラは横に ±48 px の円弧で動き、ガラスの背後の線が屈折でずれる様子を見せる。ガラスの背後に**線を置くこと**が作品の肝（屈折が見える）。

**シーン**: キャンバス 1920×1080（16:9）、色 `#ECE6D6`、環境 Studio（強さ 1.0）。ループ 4.0 s @ 15 fps = 60 フレーム。起動時のビュー **2D**、Depth 30 px。カメラモーション **parallaxDrift** amount 48px。

| 色 | HEX | 用途 |
|---|---|---|
| Cream | `#ECE6D6` | キャンバス、Background |
| Ink | `#14130F` | ストライプ、十字線、ルーラー、ラベル |
| Terracotta | `#C65A3C` | コーナーフレーム、レジストレーションの弧 |
| Grid | `#D3CCB9` | 細かい方眼 |
| Stone | `#8F8A7C` | 予備（二次テキスト） |

フォント: すべてのラベルと目盛り数字: JetBrains Mono 500（大文字、字間 0.14em）。

レイヤー（# 0 = 最背面。Layers パネルは逆順で表示）:

| # | 名前 | kind · sub | 位置 | サイズ | 回転 | Z オフセット | 不透明度 |
|---:|---|---|---|---|---|---:|---:|
| 0 | Background | `background` | (0, 0) | 1920×1080 | — | 0 | 1.0 |
| 1 | Stripes | `marks · grid` | (-595, 0) | 461×820 | — | 0 | 1.0 |
| 2 | Grid | `marks · grid` | (0, 0) | 1920×1080 | — | 0 | 1.0 |
| 3 | Corner Frame | `marks · cornerFrame` | (0, 0) | 1840×1000 | — | 0 | 1.0 |
| 4 | Registration | `marks · registration` | (456, 76) | 820×820 | — | 0 | 1.0 |
| 5 | Crosshair | `marks · crosshair` | (0, -30) | 1500×800 | — | 0 | 1.0 |
| 6 | Ruler | `marks · ruler` | (250, 480) | 1300×36 | — | 0 | 1.0 |
| 7 | Label · Title | `marks · label` | (-687, -478) | auto ≈277×22 | — | 0 | 1.0 |
| 8 | Label · Mod | `marks · label` | (558, -478) | auto ≈537×22 | — | 0 | 1.0 |
| 9 | Glass Prism | `object3d · prism` | (36, 248) | 560×150 | 20°, 0°, 34° | 40 | 1.0 |
| 10 | Glass Sphere | `object3d · sphere` | (456, 76) | 440×440 | — | 20 | 1.0 |
| 11 | Glass Torus | `object3d · torus` | (240, -173) | 560×412 | -50°, 0°, 14° | 60 | 1.0 |

プロパティ・材質・モーション:

| # | プロパティ | 材質 | モーション |
|---:|---|---|---|
| 0 | color=#ECE6D6 | — | none |
| 1 | style=hatch; angle=45°; pitch=64; weight=32; color=#14130F | — | none |
| 2 | style=lines; spacing=60; weight=2; color=#D3CCB9 | — | none |
| 3 | arm=160; weight=3; color=#C65A3C | — | none |
| 4 | ring r=300 weight=2 color=#14130F; arcs r=340 and r=380, span 100° from -10°, weight=4 color=#C65A3C; center tick 24 | — | spin 1 turn · Z · cycles 1 · phase 0.00 |
| 5 | style=cross+ticks; weight=2; color=#14130F; center gap=48; ticks: minor every 12 (len 8), major every 60 (len 20) | — | none |
| 6 | orientation=horizontal; minor every 10 (len 8); major every 50 (len 16); numerals every 100 (mono 12); color=#14130F; weight=2 | — | drift 40 px · X · cycles 1 · phase 0.00 |
| 7 | text="CALIBRATION CHART"; font=JetBrains Mono; weight=500; size=22; tracking=0.14em; color=#14130F | — | none |
| 8 | text="0°    45°    90°          MOD. 04"; font=JetBrains Mono; weight=500; size=22; tracking=0.14em; color=#14130F | — | none |
| 9 | length=560; edge=150 | preset=glass, tint=#FFFFFF, transmission=1.0, ior=1.52, thickness=200, roughness=0.02, dispersion=0.8 | sway 6° · Z · cycles 1 · phase 0.00 |
| 10 | diameter=440 | preset=glass, tint=#FFFFFF, transmission=1.0, ior=1.5, thickness=160, roughness=0.02, dispersion=0.3 | float 18 px · Y · cycles 1 · phase 0.33 |
| 11 | major radius=200; tube radius=78 | preset=glass, tint=#F4F8F8, transmission=1.0, ior=1.45, thickness=90, roughness=0.05, dispersion=0.5 | spin 1 turn · Z · cycles 1 · phase 0.00 |

**構図メモ**: ラベルは大文字 + 字間 0.14em。ストライプは左のボックス（461 × 820）に 45° のハッチ（太さ 32、ピッチ 64）、クリップされる。登録マーク（registration）は球と同心にして、球が円の中に収まって見えるようにする。プリズムは右上へ 34° 傾け、背後にルーラーが通る。

### 10.3 (c) Glass Type — 参照 `brief/refs/02`

**意図**: 黒の地に、水平にスライスされた押し出しガラス文字 "STR / ATA"。スライスを交互にずらして厚みを見せる。背後に水色（`#2FD0E3`）のバーを通し、ガラスを通して**色が屈折する**ところを見せる。奥に灰色の絹のような霞（Haze）がゆっくり流れる。起動時は **Explode 表示**、カメラは ±4 % ドリー呼吸。

**シーン**: キャンバス 1080×1440（3:4）、色 `#000000`、環境 Studio（強さ 1.2）。ループ 4.0 s @ 15 fps = 60 フレーム。起動時のビュー **Explode**、Depth 60 px。カメラモーション **dollyBreathe** amount 4%。

| 色 | HEX | 用途 |
|---|---|---|
| Black | `#000000` | キャンバス、Background |
| Cyan | `#2FD0E3` | ガラスの背後のアクセントバー |
| White | `#F4F4F4` | ラベル、十字線 |
| Haze | `#6B6B6B` | 手続き生成 Haze の平均グレー |
| Steel | `#9FB4B9` | ガラスの色味の候補 |

フォント: 3D Type: Three.js タイプフェース JSON "helvetiker_bold"（バンドル）; ラベル: JetBrains Mono 500（字間 0.10em）。

レイヤー（# 0 = 最背面。Layers パネルは逆順で表示）:

| # | 名前 | kind · sub | 位置 | サイズ | 回転 | Z オフセット | 不透明度 |
|---:|---|---|---|---|---|---:|---:|
| 0 | Background | `background` | (0, 0) | 1080×1440 | — | 0 | 1.0 |
| 1 | Haze | `image` | (0, 0) | 1080×1440 | — | 0 | 0.9 |
| 2 | Label · Fig | `marks · label` | (-341, 634) | auto ≈277×52 | — | 0 | 1.0 |
| 3 | Cyan Bar A | `shape · rect` | (-20, 160) | 760×30 | — | 0 | 0.92 |
| 4 | Cyan Bar B | `shape · rect` | (30, -155) | 700×30 | — | 0 | 0.92 |
| 5 | Type Upper | `type3d` | (0, 230) | auto ≈740×240 | — | 30 | 1.0 |
| 6 | Type Lower | `type3d` | (0, -190) | auto ≈740×240 | — | 60 | 1.0 |
| 7 | Crosshair | `marks · crosshair` | (330, 560) | 96×96 | — | 0 | 1.0 |
| 8 | Label · Index | `marks · label` | (411, -650) | auto ≈139×18 | — | 0 | 1.0 |

プロパティ・材質・モーション:

| # | プロパティ | 材質 | モーション |
|---:|---|---|---|
| 0 | color=#000000 | — | none |
| 1 | source=procedural "silk" (see formula), grayscale; fit=cover; relief=0 | — | drift 20 px · X · cycles 1 · phase 0.00 |
| 2 | text="FIG. 07\nSLICED GLASS"; font=JetBrains Mono; weight=500; size=18; tracking=0.10em; leading=1.45; color=#F4F4F4 | — | none |
| 3 | fill=#2FD0E3; stroke=none; radius=0 | — | drift 14 px · X · cycles 1 · phase 0.50 |
| 4 | fill=#2FD0E3; stroke=none; radius=0 | — | drift 14 px · X · cycles 1 · phase 0.00 |
| 5 | text="STR"; typeface=helvetiker_bold; size=330 (cap ≈240); extrude=140; bevel=6; slices=7; sliceGap=6; shifts(px)=[0,+24,-12,+36,-24,+12,0] | preset=glass, tint=#FFFFFF, transmission=1.0, ior=1.5, thickness=140, roughness=0.02, dispersion=0.4 | wave 20 px · X · cycles 1 · phase 0.00 |
| 6 | text="ATA"; typeface=helvetiker_bold; size=330; extrude=140; bevel=6; slices=7; sliceGap=6; shifts(px)=[0,-24,+12,-36,+24,-12,0] | preset=glass, tint=#FFFFFF, transmission=1.0, ior=1.5, thickness=140, roughness=0.02, dispersion=0.4 | wave 20 px · X · cycles 1 · phase 0.50 |
| 7 | style=cross; gap=16; weight=2; color=#F4F4F4 | — | none |
| 8 | text="STRATA / 07"; font=JetBrains Mono; weight=500; size=18; tracking=0.10em; color=#F4F4F4 | — | none |

**Haze（procedural "silk"）の定義**: 1080 × 1440 のグレースケール画像を手続き生成する（毎回同じ結果）。5 本の帯 `(base, amp, phase, opacity, width)` = (380, 150, 0.10, 0.42, 120)、(560, 190, 0.50, 0.30, 150)、(760, 140, 0.80, 0.46, 110)、(930, 170, 0.30, 0.26, 140)、(1130, 120, 0.65, 0.32, 100) を、`y(x) = base + amp · sin 2π(1.35·x/1080 + phase) + 0.4·amp · sin 2π(3.1·x/1080 + 2·phase)` の曲線に沿って太さ `width` の白い線として描き、偶数番目は σ = 34 px、奇数番目は σ = 60 px のガウスぼかしをかける。帯の合成不透明度は 0.8。最後に中心 (0.55, 0.5)・半径 0.75 の放射状の黒（中心から 0.55 まで α0、1.0 で α0.85）を重ねる。

**3D Type の組み**: 上段 "STR" の cap 高 240（size 330）、下段 "ATA" も同じ。押し出し 140、ベベル 6、**7 スライス**、スライス間隔 6 px。スライスごとの X オフセットは、上段 `[0, +24, −12, +36, −24, +12, 0]`、下段 `[0, −24, +12, −36, +24, −12, 0]`（px）。ガラスの背後にあるシアンのバー A / B は、ガラスのスライスのうちバーに重なるものだけが水色を帯びて見える（屈折）。

### 10.4 共通ルール

- **コピーはテンプレートに含まれる固定文**（編集可）。ユーザーのブランドや実在企業名を使わない。
- 3 つとも `Background` はロックされた最背面。`Canvas Color` と同期。
- 3 つとも、ループ 1 周の最初と最後のフレームが連続すること（§9）。位相の選び方: 1 つのレイヤーに複数の動きを重ねない。全体を同じ位相にせず、`phase` を 0.00 / 0.25 / 0.33 / 0.50 などにずらして「呼吸がそろわない」ようにする。

---

## 11. アクセシビリティ

- **コントラスト**（パネル `#0F0F0F` 上）: `t1` 16.4 / `t2` 8.1 / `t3` 4.9（AA）/ アクセント文字 5.7。`t_dis`（`#4A4A4A`）は無効専用（読ませる情報に使わない）。アクセント塗りの上の文字は黒（`#0A0A0A`、5.9）。
- **キーボード**: すべての操作がキーボードで可能。フォーカスリングは常に見える（2 px、white α0.90）。Tab 順は §2.3。Segmented と Tabs は矢印キー、メニューは矢印 + Enter / Esc、スライダーは矢印 / Home / End。
- **ARIA**: Segmented = `radiogroup`、Tabs = `tablist`、Toggle = `switch`、Slider = `slider`、Layers = `listbox`（`aria-multiselectable`）、ProgressBar = `progressbar`、ダイアログ = `dialog` + `aria-modal`、トースト = `role="status"`（error は `alert`）。アイコンのみのボタンには `aria-label`（ツールチップと同文）。
- **色だけに頼らない**: 選択行はアクセントバー + 背景、エラーはアイコン + 文言、ギズモの軸は色 + ラベル（トライアドの X Y Z）。
- **モーション**: `prefers-reduced-motion` で UI の transition とビュー切替を即時に。作品のループは止めない。
- **最小クリック領域**: 24 × 24（デスクトップ前提。タッチは v1 の対象外）。

---

## 12. エンジニア向け引き継ぎ

### 12.1 実装の順序（推奨）

1. `tokens.css` を取り込み、`tokens.json` の `viewport` セクションを描画コードから参照する（グリッド・枠・ギズモ・カメラの数値はここが唯一の出典）。
2. コンポーネント（§4）を状態込みで実装し、`mockups/04-components.svg` とピクセル比較する。
3. レイアウト（§2）→ Layers / Inspector / Timeline（§6）→ ビューポートオーバーレイ（§3）。
4. Export ダイアログ（§7.4）、テンプレート選択（§7.1）。

### 12.2 モックアップが近似していること（作品の見た目の基準にしない）

- 透視はレイヤーごとの**アフィン近似**。実際は WebGL の透視投影で描く。
- ガラスの屈折は**背面の複製を反転・拡大してクリップ**する偽装。実装は物理（透過 + IOR + 厚み + 分散）で描く。
- 3D オブジェクトの影・コースティクスは描いていない。
- テンプレート (c) の Haze は式の近似描画。**式（§10.3）が正**。

### 12.3 判断が必要 / 仮定している点

| # | 内容 | 仮定 |
|---|---|---|
| D1 | 起動時の挙動 | 初回のみテンプレート選択。以降は自動保存から復元。Esc でテンプレート 01 |
| D2 | Group（レイヤーの入れ子） | v1 では任意。LayerRow の仕様は用意（§4.14） |
| D3 | WebM / Relief / Light helper（Should） | 未実装なら UI を**出さない**（空のタブや disabled の行を残さない）。ただし WebM タブは非対応ブラウザでは disabled で見せる |
| D4 | 書き出しの Size | Size は幅の指定。高さはキャンバス比から（切り上げ） |
| D5 | フォント | Inter と JetBrains Mono をバンドル。ライセンスは OFL |
| D6 | Zoom | 12.5〜400 %。Fit の既定は 32 % 前後（枠が大きすぎない設計） |
| D7 | 日本語 UI | v1 は英語のみ。文言辞書を 1 か所に |

### 12.4 トークンの使い方

- UI のスタイルは **semantic トークンだけ**（`--color-surface-panel`, `--size-control-md` など）。primitive（`--color-neutral-150` 等）は使わない。
- 寸法で token が無いもの（モックアップの個別値）は本書の数値が正。足りないトークンを見つけたら `tokens/` に追加して構わない（命名: `--{category}-{concept}-{variant}`）。
- `tokens.json` は DTCG 形式（`$value` / `$type`、エイリアスは `{primitive.color.neutral.100}`）。`viewport` と `artwork` は CSS 変数にも出力しているが、描画コードは JSON を読む。

### 12.5 モックアップの再生成

`design/_src/` の Python スクリプト（標準ライブラリのみ）で全 SVG と tokens を再生成できる（`design/README.md` 参照）。

---

## 付録 A. 数値早見表（1440 × 900）

| 項目 | 値 |
|---|---|
| TopBar | 48 |
| Layers / Inspector 幅 | 272 / 304 |
| Timeline 高 | 168（40〜320） |
| ビューポート | 864 × 684、中心 (704, 390) |
| 枠 fit | `min(0.64·Vh/H, 0.72·Vw/W)` |
| ViewControl | 320 × 80、下端 −16、中央 |
| ツールバー / Help / Zoom | 144×32 左上 +16 / 24×24 右上 +16 / 64×24 右下 +16 |
| コントロール高 | 20 / 24 / 32 |
| 行ピッチ | 28 |
| LayerRow | 48、サムネイル 32 |
| グリッド | minor 60 / major 300、フェード 800 → 2400、LOD 6 → 12 px |
| ビュー切替 | 600 ms、cubic-bezier(.65, 0, .35, 1) |
| Explode カメラ | yaw −38°、pitch 14°、fov 24°、フレーミング 1.22 |
| Depth | 0〜240、既定 80 px |
| ループ尺 | 1.0〜10.0 s、既定 3.0 s（テンプレートにより 3.0 / 4.0） |
| FPS | 12 / 15 / 24 / 30、既定 15 |
