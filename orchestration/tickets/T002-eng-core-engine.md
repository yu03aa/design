# T002 — コアエンジンと機能ベースライン（エンジニア部署）

あなたは **エンジニア部署**（Codex）です。統括（PM）からのチケットに基づいて実装します。

## 作業場所と制約

- worktree: `/Users/yu24/orca/design/.worktrees/engineering`（ブランチ `dept/engineering`）。アプリはこの worktree の**ルート**に作る（ルートで `npm run dev` が動くこと）。
- 最初に `AGENTS.md` と `brief/BRIEF.md` を読む。参考画像は `brief/refs/`。
- **`design/`・`brief/`・`AGENTS.md`・`orchestration/` は編集禁止。** git の commit / merge もしない（統括が行う）。
- `npm run dev` などの常駐プロセスは起動しない（統括が dev サーバーを起動し、HMR で常時確認している）。検証には `npm run build`、`npm run typecheck`、`npm test` を使う。
- 作業記録は `engineering/LOG.md` に残す（何を作ったか、設計判断、既知の課題）。
- デザイン部署が並行して `design/` に UI 仕様を作成中で、次のチケット（T003）で UI の見た目を全面的に適用する。**今回は機能とアーキテクチャを優先する。** UI は仮の見た目でよいが、色・余白・文字は必ず `src/styles/tokens.css` の CSS 変数経由にし、後で差し替えやすいコンポーネント構造にしておくこと。
- 仮 UI の方向性: 近黒（#0A0A0A 前後）、モノクロ、小さめの文字、細い罫線、アクセントは 1 色（#FF4A1C）。

## 技術スタック（指定）

- Vite + React + TypeScript（strict）
- three、@react-three/fiber、@react-three/drei
- zustand（状態管理）
- gifenc（GIF エンコード。Web Worker で実行）
- vitest（ユニットテスト）
- **実行時に CDN へ依存しない。**
  - drei の `Environment preset` は HDR を CDN から取得するため禁止。`<Environment>` 内に `Lightformer` を置く手続き生成の環境にする（Studio / Sunset / Night の 3 プリセット）。
  - フォントはシステムフォント（日本語: Hiragino Sans, "Noto Sans JP", "Yu Gothic"）と、ローカルにバンドルした typeface JSON（3D Type 用。`three/examples/fonts` から import）を使う。
- npm scripts: `dev` / `build` / `preview` / `typecheck` / `test`

## アーキテクチャ要件

### 1. ドキュメントモデル（`src/model/`）

```text
Project { version, name, canvas{aspect,width,height,color,environment}, loop{duration,fps},
          view{mode:'2d'|'explode'|'orbit', depth(px)}, camera{motion, amount},
          layers: Layer[] }
Layer 共通 { id, name, kind, visible, locked, transform{position,rotation,scale}, z(px),
          opacity, blend, motion{preset, amplitude, cycles(int>=1), phase(0..1), axis} }
```

- kind は `background` | `text` | `shape` | `image` | `marks` | `object3d` | `type3d`。種別ごとのプロパティを持つ判別共用体にする。
- 単位は px。内部ではワールド単位に換算する（例: 100px = 1 unit）。
- スキーマに version を持たせ、JSON の保存と読込に対応する。

### 2. ストア（`src/store/`）

- 選択（単一。可能なら複数）を持つ。
- Undo/Redo: ドラッグ中の連続変更は 1 履歴にまとめる（begin / commit トランザクション）。
- localStorage への自動保存（debounce）。
- 操作: 追加・複製・削除・並べ替え・表示切替・ロック。

### 3. モーション（`src/engine/motion.ts`）

- **純関数** `evaluateLayer(layer, phase) → { position, rotation, scale, opacity }` と `evaluateCamera(project, phase)` を作る。
- プリセット: none / float / spin / sway / pulse / orbit / drift / wave / blink / depthBreathing。カメラ: static / orbitSwing / dollyBreathe / parallaxDrift。Explode の呼吸もここで扱う。
- 周期数は整数で、`phase=0` と `phase=1` が完全に一致すること。**vitest で全プリセットの継ぎ目を検証する。**
- 時刻管理（`src/engine/clock.ts`）: 再生・停止・スクラブに対応する。書き出し中は外部から phase を指定して駆動する。
- 各 Object3D への適用は、単一のアップデータが行う（コンポーネントごとの useFrame に散らさない）。書き出しで任意の phase を確実に再現するため。

### 4. シーン（`src/scene/`）

- **ファインダー枠（WYSIWYG）**: ビューポート中央に固定した、書き出し範囲を示す枠（アスペクト比は canvas に従う）。周囲に広い余白をとり、枠外は減光する。どのビューでも枠内がそのまま書き出される。書き出し時は、現在のカメラから枠の範囲だけを切り出す視錐台（`setViewOffset` または fov とアスペクトの再計算）でレンダリングする。
- **2D View**: 正面からの低 FOV カメラ。Background レイヤーが枠にぴったり収まる。
- **Explode**: 斜めからの視点（ref 01 のように左手前から見る角度）。レイヤーの Z = 並び順 × depth × 分解係数 + layer.z。分解係数と視点は約 600ms で補間する。
- **Orbit**: OrbitControls による自由視点。
- **ワークスペース**: 無限グリッド（minor/major、遠方でフェード）。
- **補助表示は Three.js のレイヤー 1 番に分ける**: グリッド、枠、選択アウトライン、ギズモ、ライトヘルパー。書き出し時のカメラからは除外する。
- **2D レイヤー**（text / shape / marks / background）: 高解像度の CanvasTexture を貼った平面で描画する。日本語の文字組に対応する（フォント、ウェイト、サイズ、字間、行間、揃え、縦書きは任意）。
  - marks: grid / crosshair / ruler / registration / barcode / cornerFrame / label の各サブタイプをパラメトリックに描画する（ref 06 の技術図面風）。
- **image**: アップロード（ファイル選択とドラッグ＆ドロップ）し、DataURL で保存する。任意で深度マップを読み込み、分割した平面を displacement で変位させたレリーフにする。深度マップがなければ「輝度から推定」も選べる。
- **object3d**: sphere / torus / box / prism（三角柱）/ cylinder / capsule / ring。
  - 素材プリセット: glass（MeshPhysicalMaterial の transmission / ior / thickness / roughness / dispersion。画質がよければ drei の MeshTransmissionMaterial も可）、chrome、matte、emissive、clay。
  - パラメータはすべてインスペクターから編集できるようにする。
- **type3d**: TextGeometry による押し出し文字（ラテン文字）。素材プリセットを共通化する。任意で「水平スライス」（ref 02 のように文字を水平の帯に分割し、帯ごとに隙間とずれを付ける）。
- **選択**: クリックで選択し、drei の TransformControls（移動 W / 回転 E / 拡縮 R）を付ける。グリッドスナップ（トグル）に対応する。ロック中のレイヤーは選択できない。

### 5. 書き出し（`src/export/`）

- **GIF**
  - frames = round(duration × fps) とし、phase_i = i / frames（最終フレームは先頭と重複させない）。
  - 補助表示を除外し、枠で切り出し、指定サイズ（幅 480 / 640 / 800 / 1080）で WebGLRenderTarget にレンダリングし、readPixels（上下反転を補正）でピクセルを取得する。
  - Worker 内の gifenc で量子化する（global palette と per-frame を選択可、色数 32〜256）。repeat=0（無限ループ）。delay は fps に従う。
  - 進捗、キャンセル、完了後のプレビューとダウンロードに対応する。
  - 品質向上のため、2 倍でレンダリングしてから縮小するオプションを付ける。
- **PNG**: 現在の phase で 1 枚を書き出す（倍率 1x / 2x）。
- **WebM**（Should）: 決定的に再生しながら MediaRecorder で録画する。
- **JSON**: プロジェクトの保存と読込。

### 6. UI（仮の見た目、構造は本番想定）

- コンポーネント: AppShell / TopBar / LayersPanel / Viewport（+ ViewControl のフローティングコントロール: Depth スライダーと 2D・Explode・Orbit の切替）/ Inspector / Timeline / ExportDialog / TemplatePicker。
- ショートカット:

  | キー | 操作 |
  |---|---|
  | W / E / R | 移動 / 回転 / 拡縮 |
  | Del / Backspace | 削除 |
  | ⌘D | 複製 |
  | ⌘Z / ⇧⌘Z | 元に戻す / やり直す |
  | Space | 再生 / 停止 |
  | 1 / 2 / 3 | 2D / Explode / Orbit |
  | H / L | 表示切替 / ロック |
  | [ / ] | 並び順の前後 |
  | Esc | 選択解除 |
  | ? | ショートカット一覧 |

### 7. テンプレート（`src/templates/`）

- 仮のものを 3 つ作る。アートディレクションは T003 でデザイン仕様に合わせて差し替える。
  - (a) Explode ポスター: 黒地、オレンジ、大見出し「創造」、ロゴタイプ「KŌHA」、技術系の小さな文字、バーコード、ガラス球
  - (b) ガラスのキャリブレーションチャート: クリーム地、斜めストライプ、グリッド・十字線・目盛り、ガラスのトーラス / プリズム / 球
  - (c) ガラス文字: 黒地、水平スライスしたガラスの押し出し文字、シアンのアクセントバー
- 起動時は (a) を Explode 表示で開く。

## 完了条件

- `npm run build`、`npm run typecheck`、`npm test` がすべて通る。
- テンプレート (a) が描画され、レイヤーの選択・変形・Explode 切替・再生・GIF 書き出しまで一通り動く。
- `engineering/LOG.md` を更新する。
- 最後に日本語で、実装した内容、未実装・既知の課題、T003（デザイン適用）に向けた注意点をまとめて返答する。
