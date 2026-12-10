# STRATA

STRATA は、文字・図形・画像・製図マークとガラスなどの 3D オブジェクトを重ね、奥行きを分解しながら編集するキーグラフィック制作ツールです。各レイヤーとカメラに完全ループする動きを付け、ファインダー枠内の作品を GIF・PNG・WebM として書き出せます。デスクトップ Chrome 向けのローカル保存型デモです。

## 主な機能

- 2D / Explode / Free Orbit のビューと Depth 編集
- 日本語テキスト、図形、画像、製図マーク、3D 形状、スライスした立体文字
- Glass / Chrome / Matte / Emissive / Clay と同梱環境ライティング
- レイヤー別モーション、カメラ・Depth のループ、波形タイムライン
- GIF の色数・パレット・ディザ・2×レンダー、透明 PNG、WebM
- Undo / Redo、ショートカット、自動保存、プロジェクト JSON の保存・読込
- Explode Poster / Glass Calibration Chart / Glass Type のテンプレート

## 起動と検証

Node.js と npm を用意し、このディレクトリで実行します。

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ に本番用ファイルを生成
npm run typecheck
npm test
```

部署での作業中は統括の dev サーバーを共有し、各部署で常駐サーバーを追加起動しません。フォント・環境光は同梱または手続き生成で、実行時に CDN を使用しません。

## 部署と受け渡し

統括（PM）がチケットを起票し、デザイン部署が仕様とレビューを、エンジニア部署が実装と自動検証を担当します。部署ごとに git worktree を分け、コミット・マージ・push は統括が行います。[AGENTS.md](AGENTS.md) と [オーケストレーション手順](orchestration/README.md) を参照してください。

## ディレクトリ

```text
brief/                 プロダクト要件・参考画像（PM 所有）
design/                Plate 仕様・正本トークン・アイコン・モックアップ
src/components/        エディタ UI
src/scene/             Three.js シーン・共有透過バッファ・ジオメトリ
src/engine/            位相モーション・カメラ・投影
src/model/             プロジェクトモデルと JSON 検証
src/store/             編集履歴と自動保存
src/export/            作品レンダリングと GIF Worker
src/templates/         3 種の作例と手続き画像
public/                favicon・フォントライセンス
engineering/           実装記録・判断・QA ランナー
orchestration/         チケット・ボード・受け渡しスクリプト
```

実画面の証跡は [orchestration/artifacts/screens/](orchestration/artifacts/screens/)、実装記録と検証制約は [engineering/LOG.md](engineering/LOG.md) にあります。GPU ごとの屈折・WYSIWYG・書き出し性能は実ブラウザーで確認してください。
