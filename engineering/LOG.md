# Engineering Log

## T002 — コアエンジンと機能ベースライン

- 作業日: 2026-12-10（JST）
- 担当: エンジニア部署 / Codex
- 対象: `orchestration/tickets/T002-eng-core-engine.md`
- 状態: 実装・自動検証済み。実ブラウザーでの描画と一連の操作確認は環境制約により未完了（下記）。
- アプリは worktree ルート。commit / merge / push、常駐プロセスの起動、所有範囲外の変更は実施していない。

### 実装した内容

- Vite / React / TypeScript strict のアプリを新規作成。`dev`, `build`, `preview`, `typecheck`, `test` を設定。npm lockfile を追加。
- `src/model/project.ts`: version 1 の判別共用体と Zod 検証。7種のレイヤー、px 単位、素材、モーション、ビュー、キャンバスを定義。JSON 読込時にはバージョン、重複 ID、背景、アスペクト、数値範囲、整数周期、DataURL を検証する。
- `src/store/editor.ts`: Zustand。単一選択、追加、複製、削除、並べ替え、表示・ロック、Undo / Redo（60履歴）、begin / commit / rollback。ギズモ、数値入力、スライダーはトランザクションを使用。localStorage は700msの debounce、容量超過時はJSON保存を案内する。
- `src/engine/`: 全10レイヤープリセット、全4カメラプリセット、Explode の呼吸を純関数で評価。入力位相を先に正規化し、小数の位相オフセットでも0と1の結果が完全一致する。再生・停止・スクラブ・書き出し用外部位相に対応。
- `src/scene/`: 単一のアップデータが各レイヤー・カメラ・補助表示を更新。100px = 1 world unit。2D / Explode / Orbit、約600msを目安としたビュー補間、Depth、無限グリッド、中央固定ファインダー、枠外の減光、選択枠、TransformControls（W/E/R）と10px・15°・0.1倍スナップ。
- 2Dレイヤーは最大2倍 / 4096px の CanvasTexture。日本語、フォント、ウェイト、サイズ、字間、行間、揃えを編集できる。図形6種、技術マーク7種をパラメトリックに描画。
- 画像はファイル選択・ドロップでDataURL保存。深度マップまたは輝度からCPUで頂点を変位させ、法線を再計算するレリーフ。画像1枚は12MBまで。
- 立体プリミティブ7種、Glass / Chrome / Matte / Emissive / Clay と素材パラメーター。3D文字はバンドルした Helvetiker Bold と TextGeometry、水平スライス・隙間・交互の横ずれに対応。
- Studio / Sunset / Night は Environment + Lightformer の手続き生成。環境HDR・フォント・素材の実行時CDNアクセスはない。
- `src/export/`: 現在のカメラを複製して `setViewOffset` でファインダーのみ切り出す。RenderTarget + readPixels + 上下反転。補助表示はカメラのレイヤー0から除外。キャンセル・例外時にもターゲット、時刻、再生状態、編集状態を復元する。
- GIF: `round(duration × fps)` フレーム、`i / frames` の位相。gifenc は専用Worker内。global / per-frame palette、32/64/128/256色、ordered dither、2倍描画からの縮小、進捗、キャンセル、プレビュー、ダウンロード。全体パレットは最大10位相のサンプルから生成し、フレームは1枚ずつ転送する。GIFの1/100秒単位の丸め誤差はフレームごとに分配する。
- PNG: 現在位相の1x / 2x。WebM: 決定した位相列をCanvasへ描画し、MediaRecorder + requestFrameで録画。JSONの保存・読込。
- コンポーネント: AppShell / TopBar / LayersPanel / Viewport + ViewControl / Inspector / Timeline / ExportDialog / TemplatePicker。全指定ショートカットと一覧ダイアログ、レイヤー名変更、ドラッグ並べ替え。
- テンプレート3種。初回は KŌHA / 創造のExplodeポスター。自動保存が存在すると復元内容を優先。

### 設計判断

- ファインダーのDOM減光・ラベルとThree.jsの枠線は、共通の `getFinderRect` を使う。枠線・グリッド・選択枠・ギズモの全子要素はThree.jsレイヤー1。書き出しカメラはレイヤー0のみ。DOM要素は書き出し処理に入らない。
- `src/engine/sceneMath.ts` のレイヤー適用・距離計算・カメラ切り出しを、プレビューとエクスポートで共用。書き出し中は編集・再生を固定し、開始時のファインダー寸法を保持する。Orbitの姿勢は開始時の現在位置を用いる。
- 同一Z平面の2D素材にはレイヤー順のpolygon offsetを与え、定義されたZ式を保ちつつz-fightingを避ける。
- TransformControlsの内部ピッカーレイキャスターにも補助レイヤー1を有効化した。three-stdlibのprivate実装への小さなアダプターのため、依存更新時に要確認。
- フォント・画像が編集以外の変形や再生で再生成されないよう、CanvasTextureは見た目のプロパティだけでキャッシュする。
- UIは暫定。色・余白・文字は `src/styles/tokens.css` のCSS変数を利用し、Three.jsのワークスペース・グリッド・選択色も同じトークンを読む。作品自身の色・文字・寸法はプロジェクトモデルに保存する。
- Zodを実行時スキーマ検証に、gifuct-jsをテスト時の独立したGIFデコーダーに追加した。

### 検証結果

- `npm run typecheck`: 成功。
- `npm test`: 7ファイル / 204件すべて成功。
- `npm run build`: 成功。Zod内部のPURE注釈についてRollupの警告が2件あるが、ビルドは完了する。
- テスト: 全モーション × 整数周期1/2/5 × 位相オフセット0/0.13/0.25/0.37/0.999/1の継ぎ目完全一致、カメラとExplode呼吸、純関数の非破壊性、クロック外部駆動。
- テスト: トランザクションUndo / Redo、ロック保護、複製・並べ替え・削除、debounce保存と容量超過、全テンプレートと全レイヤー種別のスキーマ、壊れたJSONモデルの拒否。
- テスト: Z位置の式、任意位相の再適用、全アスペクト比での2D背景の完全フィット、Explode相当・Orbit相当のカメラでプレビュー枠とエクスポートの投影座標一致、補助レイヤー除外。
- テスト: GIFの重複しない位相列、上下反転、総フレーム時間。Workerの実際のハンドラーでgifencを動かし、生成GIFをgifuct-jsで独立デコード。両パレット方式の寸法・フレーム数・画素色・delay・NETSCAPE無限ループ設定を確認。
- PMが起動済みの `http://localhost:5173` がこのアプリのHTMLを返すことを確認。こちらではサーバーを起動していない。
- **実ブラウザーの描画・操作・GPU書き出しは未確認。** Chrome / cached headless shell は macOS sandbox の `bootstrap_check_in ... Permission denied (1100)` により起動不可。Computer Useも `The browser access host is unavailable`。これをもって画面確認済みとはしていない。PM側でテンプレート(a)の描画→選択→ギズモ変形→ビュー切替→再生→GIF/PNGを通して確認する必要がある。800px / 3秒 / 15fps の所要時間、60fps目標、GPU別の反射・透過の見え方も未測定。

### 未実装・既知の課題

- 複数選択、縦書き、法線マップ入力、ライトをドラッグする再ライティングは未実装（任意 / Should）。
- 水平スライスは三角形を帯域で切り出す方式。切断面のキャップは生成していないため、極端な角度では開いた断面が見える。ガラスはMeshPhysicalMaterialによる近似で、参考画像のような物理コースティクスはない。
- WebMはフレームの内容を決定的に評価するが、MediaRecorderの時間・対応コーデックはブラウザーと負荷に依存。GIF / PNGを基準出力とする。
- 自由視点の具体的なOrbit姿勢はJSONには保存しない（view.mode / depth とカメラモーションは保存）。再読込後は初期姿勢からOrbitする。
- 日本語の3D文字は対象外。Helvetikerにない文字は `?` に置き換える。2D日本語はOSのシステムフォント差で字形が変わる。
- 大きい画像はlocalStorage容量を超えうる。自動保存失敗は表示し、JSON保存で回避する。大容量のプロジェクトJSONは45MBまで、レイヤーは100まで。
- バーコードは装飾用のパラメトリックパターンで、可読コードのエンコードはしない。

### T003（デザイン適用）への引き継ぎ

1. `src/styles/tokens.css` の役割トークンを正式デザイントークンへ対応させ、`src/styles/app.css` と各コンポーネントのレイアウトを変更する。構造と見た目を分離しているため、モデル・モーション・書き出しは維持できる。
2. `src/templates/index.ts` のレイヤー構成・色・位置・モーションとTemplatePickerの仮プレビューを正式作例へ差し替える。
3. `src/scene/finder.ts` はDOM表示と書き出しが共有する座標契約。ファインダーの余白を変える場合はこの関数を変更し、投影一致テストを維持する。
4. CSSトークンをThree.jsへ読む処理はSceneのReact再描画時に反映する。CSSのみHMRで更新した際は、必要に応じてリロードして補助表示色を確認する。
5. レビュー用スクリーンショットの取得、実ブラウザーの主要操作とGIF性能・品質確認をPMに引き継ぐ。
