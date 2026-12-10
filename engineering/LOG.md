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

## T004 — QA不具合修正とR00反映

- 作業日: 2026-12-10（JST） / 担当: エンジニア部署 Codex
- 対象: `orchestration/tickets/T004-eng-qa-fixes-r00.md`
- 状態: 修正実装・自動検証済み。**実ブラウザー/GPUの目視・PNG/GIF書き出し確認は環境制約で未完了**。
- `design/` はエンジニア側には未同期だったが、デザイン worktree の `design/reviews/R00.md` を探索して参照した。R00の優先値・矛盾・実装判断は `engineering/QUESTIONS.md` に記録した。
- commit / merge / push / devサーバー起動は行っていない。所有範囲外のファイルは編集していない。

### 統括指摘の対応

| 指摘 | 実装結果 |
|---|---|
| P0-1 | `MeshTransmissionMaterial` + `useFBO` の共有バックドロップを実装。透明2D素材・画像・作品の影も屈折元に含み、ガラスと補助レイヤー1は除外。全ガラスで1回の追加描画。環境ドーム・ストリップ・サイズ連動厚み・面取りも追加。PNG/GIF/WebMの各フレームで、クロップ済み書き出しカメラ・出力解像度から同RTを更新する。実GPUの品質合格は未判定。 |
| P0-2 | R00 #18/19の非対称セーフエリアと520×52の1段バー。共有矩形＋投影補正によりプレビュー/書き出しの一致を維持。 |
| P0-3 | R00優先でDepth 56/64/96、yaw −28°・pitch 12°・FOV 26°。ドリーバック・四隅の自動フィット。Explode中のみ補助レイヤー1の外周線。 |
| P0-4 | Calibrationを左の縦ストライプと右上の見出しへ再構成。見出しの左端−150、縞右端−186で36px離す。 |
| P1-1 | DEV限定 `window.__strata` の指定6メソッドを公開。PNG/GIFは`Promise<Blob>`。テンプレート・ビュー切替はawait可能、位相指定は停止/正規化。統括向け実ブラウザーランナーを追加したが、起動権限エラーでGPU書き出しは未実行。 |
| P1-2 | 起動・テンプレート読込で自動再生。R00に従いreduced-motionでは停止。導入展開、ドラッグ後1.5秒の再開も追加。 |
| P1-3 | `public/favicon.svg` とHTMLのiconリンクを追加。既存サーバーでHTTP 200を確認。 |
| P1-4 | R00に合わせCanvas生成のモノクロ画像＋24pxレリーフ、9帯の面取り文字、600pxの幅制限、2/6帯のシアン吸収、位相によるスライス波を追加。シアンのベタ平面を削除し、切断面をキャップで閉じた。実GPUの可読性は未判定。 |

### R00 — 指摘番号ごとの反映

P0/P1は以下を実装した。いずれも見た目と操作感の最終判定はR01/実機確認を要する。

| # | 優先度 | 対応 |
|---|---|---|
| 1 | P0 | 不透明カットアウト＋共有透過RT。半透明・合成素材も共有RTで描く。 |
| 2 | P0 | Studio/Sunset/Nightのベースドーム、512環境、softbox/細いリム/上面/フィル、ambient .35・directional 1.5、環境切替400msフェード。 |
| 3 | P0 | Glass roughness .03、dispersion .25、サイズ連動厚み、Tint/吸収距離/鏡面、env 1.2。Box 4px・Prism 3px面取り、Type bevel 3px/4segments。Inspectorの色収差上限1、Tintと自動厚み。ChromeのP2案は対象外。 |
| 4 | P1 | 1.25倍のぼけた接地影と球/トーラスの白〜シアン集光。オフセット(+26,−34)、opacity .28/.5、直前の平面のZへ追従。疑似表現として書き出しにも含む。 |
| 5 | P1 | Torus [42,−22,8] / sway8°、Prism [20,28,−38]・150×300、Sphere190と重なり位置を適用。 |
| 6 | P0 | テンプレート別Depth、26°画角、−28°/+12°、1.25倍＋奥行きのドリーバック、自動フィット24px。 |
| 7 | P1 | 平面のアルファを18pxぼかした影、(+14,−18)/Z−1px、mix連動。グリッドは.15。作品の影として書き出す。 |
| 8 | P1 | 選択/ホバーの名前・層番号・Zの引き出し注釈、焦点以外15%減光、立体は14pxのコーナーブラケット。すべて編集専用。 |
| 9 | P1 | テンプレートの立体を配列末尾へ移動し、厚み＋余裕のZバイアス。KŌHA球は260×260×220。平面との非交差をテスト。 |
| 11 | P1 | KŌHAのロゴ168/330、バー672×8、創造260/−150、下段の間隔、球170/30、グリッド・登録マークを変更。同梱Noto Sans JP 700/900とOFLを追加。フォント読込後にテクスチャを更新する。 |
| 12 | P1 | コウハ、縦キャプション、001ステッカー、枠、3つの十字を追加。主役のZバイアスとステッカーfloat。ステッカー文字は同一Shapeに描いて分解時も離れない。 |
| 13 | P0 | 150×872の左縦帯、線幅34/ピッチ64/45°をパラメータ化。48px見出し、サブ、ルーラー、ラベルと立体の位置を再構成。 |
| 14 | P1 | 紙色#ebe6da、赤茶の48px括弧と半径150/230のリング、十字中心60/−50と10px目盛り、50pxグリッドと太い主線、4%ビネット。窓光P2は対象外。 |
| 15 | P0 | 決定的Canvas生成の800×1000モノクロ背景（放射勾配、ぼけた楕円、3%ノイズ、2pxスキャンライン）をImageとして同梱コードで生成、輝度レリーフ24。文字128/押出44/9帯/隙間3、幅600px以内。 |
| 16 | P1 | `tintedSlices` / `tintColor` / `sliceWave` / `slicePattern`を保存スキーマに追加。帯2/6の吸収色#4cc9d8、距離.8。静的階段状オフセットと振幅18pxの位相波。旧v1 JSONも読込可能。 |
| 18 | P0 | 上64・下104・左右80px。主カメラの中心投影補正とクロップ合成で非対称枠を一致させる。 |
| 19 | P1 | 1段バー、52px高/bottom20、セグメントの180ms下線スライド。注記はヘルプへ集約。小幅でDepthラベルを省略。 |
| 20 | P1 | 四隅14pxブラケット、11pxラベルと寸法、モード別減光、workspace#17181a、アスペクト変更240ms。 |
| 21 | P1 | 控えめな大小グリッド、主交点の十字、fadeDistance90、Explode時に最奥へ移動。補助レイヤー1で書き出し除外。 |
| 23 | P1 | 自動再生/reduced-motion、初回と読込の導入展開、ドラッグ後1.5秒再開、Orbit Swing ±4°、Pause表示、ループ先頭の150ms表示。 |
| 24 | P1 | pointer/LOCKED、カーソル横の名前、外周と一覧の双方向ホバー、自動スクロール、Explode +10px/×1.015と他層.85。出力時には純粋な作品姿勢へ戻す。 |
| 25 | P1 | 720ms・30msずつの正逆stagger・6%オーバーシュート、80ms遅れ900msカメラ、Depth値とZ軸の一時表示。書き出し前にUI遷移を確定する。 |

### 検証結果・書き出し

- `npm run build` / `npm run typecheck` / `npm test`: 成功（最終チェックの詳細は末尾）。Zod内のPURE注釈に既存と同じ警告2件。
- 10テストファイル、213件。既存のモーション0/1完全一致、GIF独立デコード・フレーム数・総delay・無限ループ・非重複位相に加え、共有RTの1描画/補助除外/例外時GPU状態復元、非対称枠の投影一致、自動フィット、全帯の切断面、文字600px幅、スライス波0/1一致、立体Zスロット、旧v1互換/新Tint検証を確認。
- 既存devサーバーは更新ソースを返し、`/favicon.svg` は200。常駐プロセスは起動していない。
- **PNG/GIFの実画像は生成できていない**。Playwright/headless shell起動時に `bootstrap_check_in ... Permission denied (1100)`。Computer Useもホストなし。証跡: `engineering/artifacts/T004/report.json`。
- `engineering/qa-browser.mjs` を構文検証。統括環境で3テンプレート×3ビューのPNG/GIFを保存し、0/1のPNG一致、補助ON/OFF不変、投影一致、GIFの45フレーム/3秒/無限ループと境界差分・時間を検証できる。実行手順と目視条件は `engineering/QA-T004.md`。

### 残る確認・制約

- 実GPUでの透過・縁の光・文字可読性、1280/1440の実画面、GIFの継ぎ目・補助除外・構図、800px/3秒/15fpsの30秒目標、編集60fpsは未確認。R01用のスクリーンショット6枚＋遷移3コマも未取得。
- 共有RTの1パス制約により、ガラス相互の多重屈折と物理コースティクスは対象外。疑似集光を使う。
- 既存自動保存はユーザーの編集を保つため置換しない。新しいテンプレート構成の確認にはテンプレートを再読込する。
- R00のP2（#10 #17 #22 #26、および各項目内P2案）は未対応。全体UIのv1適用・日英文言統一はT005。

### 最終チェック（2026-12-10 03:27 JST）

- `npm run build`: 成功。
- `npm run typecheck`: 成功。
- `npm test`: 10ファイル / 213件すべて成功。
- `node --check engineering/qa-browser.mjs` / `git diff --check`: 成功。
- productionの全JSを調べ、`__strata` が含まれないことを確認。
- dist内のfaviconとフォントOFLを確認。起動済みサーバーのfaviconもHTTP 200。
- 所有範囲外（design / brief / AGENTS.md / orchestration）の変更なし。

## T005 — Part A（2026-12-10）

- A1: FontFaceSetへ渡す先頭familyをスタックから抽出・一重引用。フォント失敗はconsole警告＋フォールバック描画としreadyを塞がない。load時にpending/errorsを清掃、effect終了時にも清掃。
- A2: 共有FBOをHalfFloat+MSAAから広く対応するRGBA8・非MSAAへ変更し、描画後に明示的にdetachしてからサンプリング。drei材質の識別を内部_transmissionでも補強、FrontSideで背面の重複合成を回避。プレビューと書き出しの共通経路を維持。実GPUでの黒化の原因は未確定、修正の目視合格は統括検証待ち。
- DEV API: `window.__strata.debugTransmission(true/false)` で画面右上にバッファの縮小表示。`getState().transmission` にsamples/max/mean/empty。1秒ごとに画素検査し、2回連続で黒/空ならconsole.warn。黒を作品として使う場合は誤警告の可能性あり。
- A3: ドリーバック距離を下限にしていたため過剰縮小していた。投影外接矩形からの距離を直接使い、短辺10%ずつのインセット（占有約80%）へ変更。回転のモーション包絡も振幅に応じて算出。
- A4: 旧JSONのmaxWidth未指定文字にもcanvas幅80%の上限を適用。GLASSの全前面積が9帯のスライス後も保存されることを回帰テストで確認。旧スクリーンショットの字欠けは枠のクロップを含むため実機で再確認する。
- 検証: build / typecheck / test成功（11ファイル・217件）。qa-browser.mjsの構文チェック成功。実GPUの見た目は未検証。

T005-A DONE

### T005 — Part B / C

- **Plate**: `design/tokens/tokens.css` をmainから直接importし、暫定 `src/styles/tokens.css` を廃止。DTCG JSONのエイリアス解決を追加し、枠・カメラ・グリッド・ギズモ色を正本から参照。アイコンは正本SVGへの`use`。Inter / JetBrains Mono（400/500/600、作品Inter900）、日本語Noto Sans JPを同梱、OFLをpublic/licensesへ配置。
- **レイアウトと操作**: TopBar48、Layers272、Inspector304、中央Timeline168。最小1280×800。Timeline40〜320のドラッグ/折りたたみ。NumberFieldのポインタロック・Shift/Altスクラブ、入力確定/取消/クランプ/不正値。Segmented矢印操作、Cycles Stepper長押し。レイヤー48/サムネイル32、選択・ロック・非表示・ドラッグ・リネーム・複数選択状態と追加サブメニュー。
- **Inspector / Timeline**: Transform/Depth/Appearance、材質5タイルと共通値の保持、プリセット別パラメータ。MotionのAmp単位/既定/範囲、整数Cycles1〜8、Phase、Axis無効化、同期プレビュー。SceneのCamera/Explode/Loop。TimelineはCamera・Depth・モーションレイヤー前面順、24pxルーラー/レーン、フレームスナップ、ループ端とPhaseのドラッグ。
- **枠とビュー**: 中央64%/72%の枠、16pxコーナー・100/500px目盛り・寸法/アスペクト・登録十字・同色60%減光。JSONによる60/300pxグリッド、フェード/LOD/軸色。14°/24°・−38°/+14°と600ms cubic-bezierを同時補間。Zoomチップ、カメラ追従トライアド、Depthの2D無効化、ロックのクリック通過。
- **状態と書き出し**: 初回テンプレート選択・Blank・JSONドロップ、英語UI、空状態・ロック帯・画像読込。Export880×648、GIF/PNG/WebM、800幅/128色/FS/2×の既定、Duration連動、16〜256色、Bayer/FS/None、PNG3×/先頭/透過。直近フレームと実Worker段階、設定ロック、560px進捗・残り時間・Cancel/Retry/Download。ダイアログ前の再生状態を復元。PNG/GIF共通のカメラ/透過RTを維持。
- **テンプレート**: §10の12/12/9レイヤー、1080×1350 / 1920×1080 / 1080×1440、コピー・位置・配色・Depth・ループ/カメラ/材質を適用。GLASS作例はv1のSTR / ATA・7帯と指定オフセットへ更新。Hazeは指定の5本のsilk曲線。リング内径500、Type cap高240をモデルへ追加。フォント実測で2Dテキストの欠けを防ぐ。
- **README**: ルートに製品概要・機能・npm手順・部署/運用リンク・ディレクトリを追加。
- **QAランナー**: T005出力先、favicon URLのInvalid URL修正、初回PickerをEscで閉じる処理、Plate寸法、各比率のGIF高さ、透過バッファ画像/数値を追加。通常コマンドは従来どおり。実GPUを使う場合は先頭に`STRATA_GPU=1`を追加（未指定は従来のSwiftShader）。

### ACCEPTANCE P0（35件）

「満たした」はコード・自動検証上の状態であり、実GPUのデザインレビュー合格を意味しない。目視・実操作の最終判定は統括に依頼する。全P0合格としては報告しない。

| AC | 状態 | 根拠・残る確認 |
|---|---|---|
| 001 | 満たした | 正本CSS直接import、暫定CSS廃止 |
| 016 | 満たした | 48 / 272 / 304 / 168の固定レイアウト |
| 017 | 満たした | 基準864×684、QAに実測assert追加 |
| 022 | 未達（実機判定待ち） | 1280×800のCSS配置済み、実画面の欠けを未確認 |
| 028 | 未達（実GPU判定待ち） | 共通crop/投影テスト成功、枠内画像との実比較が未実行 |
| 029 | 満たした | 64%/72%の中央fit、比率テスト |
| 033 | 満たした | rgba(10,10,10,.60)の枠外scrim |
| 034 | 満たした | 全補助layer1/DOM、export cameraはlayer0、除外テスト |
| 046 | 満たした | 同時600ms・指定bezier、継続補間の純関数テスト |
| 048 | 満たした | 正本JSONの14°/24°、−38°/+14° |
| 050 | 満たした | Depth0〜240、2D disabled、Z式テスト |
| 062 | 満たした | ラベルスクラブ・pointer lock・Shift/Alt（実操作は要確認） |
| 075 | 満たした | 48/32と全指定行状態のCSS/操作（実画面レビュー待ち） |
| 086 | 満たした | 6種類、Shape5 / Marks7 / Object7のサブメニュー |
| 090 | 満たした | Transform / Depth / Appearance、Orderと実効Z |
| 092 | 満たした | 5タイル48/8、プリセット値・範囲、Color/Rough保持 |
| 093 | 満たした | Preset/Amp/Cycles/Phase/Axis/波形、整数Stepper、Axis無効化 |
| 097 | 満たした | 時刻・F・LOOP・4FPS・Camera、skip/play |
| 098 | 満たした | 24pxルーラー/レーン、Camera→Depth→前面順、8%ループ域 |
| 103 | 満たした | 初回Picker、再訪は保存復元、Escで初期作例 |
| 106 | 満たした | inset8/破線2/6%色、80%中央画像とAdded通知 |
| 108 | 満たした | 880×648、56/40/480/72、384/496、3タブ |
| 109 | 満たした | 指定GIF全設定・既定、FS/Bayer/NoneをWorkerで独立デコード検証 |
| 110 | 満たした | 設定ロック・直近フレーム・段階/残り時間・Cancel・disabled Download |
| 116 | 満たした | round(duration×fps)、i/N、GIF独立デコード・非重複位相 |
| 122 | 満たした | 全P0キー、?の表示/再押下、入力中抑止 |
| 128 | 満たした | 全モーションの0/1完全一致、整数Cycles |
| 133 | 満たした | 3テンプレートの選択/読込 |
| 134 | 満たした | v1(a)モデル12層、寸法/配色/コピー/モーション、schema roundtrip |
| 135 | 満たした | v1(b)モデル12層、16:9、線の背後と指定カメラ/ループ |
| 136 | 満たした | v1(c)モデル9層、STR/ATA7帯・オフセット・Haze |
| 141 | 未達（仕様衝突） | A3の80% fitを優先したため、1.22倍の枠外bleedは適用せず |
| 142 | 未達（実GPU判定待ち） | FBO修正/診断実装済み。黒化解消・屈折・反転を未目視 |
| 146 | 満たした | width×ceil(ratio height)、GIFデコードテスト、QA比率assert |
| 147 | 未達（実GPU判定待ち） | 投影一致テスト成功。各ビューの実画像比較が未実行 |

- 集計: 実装・自動検証上30件、未達/判定待ち5件（022/028/141/142/147）。P1/P2の残件はQUESTIONSに列記。
- 統括の重点確認: 最初にCalibrationの2Dで`debugTransmission(true)`と透過像を確認。次に球/トーラス/プリズム・STR/ATAの欠け/断面、Explode75〜85%、1280/1440での重なり、NumberFieldのポインタロック、3ビューのPNG/GIF一致、GIF継ぎ目と処理時間。旧自動保存は保持するため、v1確認はテンプレートを再選択する。

### T005 最終検証（2026-12-10 04:43 JST）

- `npm run build`: 成功（Vite 2.10 s）。Zodの既存PURE注釈警告、約1.56MBのJS chunkサイズ警告あり。実行時FPS・GIF所要時間は未測定。
- `npm run typecheck`: 成功。
- `npm test`: 11ファイル / 224件すべて成功。フォント先頭family、GLASSの全前面積保存、全帯の切断面、3比率の80%投影包絡、v1テンプレートの構成・JSON roundtrip、600ms同時補間、全周期の0/1一致、GIF全ディザ×両パレットの独立デコードを含む。
- `node --check engineering/qa-browser.mjs` / `git diff --check`: 成功。
- 正本とアプリCSSを照合し、未定義CSS変数なし。静的Iconの未定義symbolなし。production JSに`__strata`なし。
- `design/` / `brief/` / `AGENTS.md` / `orchestration/` の変更なし。commit / merge / push / 常駐サーバー起動なし。
- 実ブラウザーのGPU描画・PNG/GIFの実画像照合は実行していない。上記P0の未達/判定待ち5件とQUESTIONSのP1/P2残件を統括へ引き継ぐ。
