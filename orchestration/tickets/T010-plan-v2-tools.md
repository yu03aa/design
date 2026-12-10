# T010 — [プラン部署 / Claude] v2 全体設計と issue 分解

あなたは STRATA プロジェクトの**プラン部署（Claude）**です。作業ディレクトリは `/Users/yu24/orca/design/.worktrees/planning`（ブランチ `dept/planning`）です。**書き込みは `plans/` 配下のみ**とします。コード（`src/` など）は読むだけで、変更してはいけません。git commit・push・ブランチ操作・長時間プロセスの起動は禁止です（統括が行います）。

## 読むもの（必読）

1. `AGENTS.md`（組織ルール。v2 のワークスペース運用の節を含む）
2. `brief/BRIEF.md`（v1 要件）と **`brief/BRIEF-v2-tools.md`（今回の要件。全ツールカタログと方針）**
3. 既存コード: `src/`（全体）、`package.json`、`engineering/LOG.md`、`engineering/QUESTIONS.md`、`README.md`
   - 現行のアーキテクチャ: Vite 7 + React 19 + TS strict + three r181 + R3F 9 + drei 10 + zustand 5 + zod + gifenc（Worker）+ vitest
4. `design/spec/DESIGN_SPEC.md` の目次程度（v1 の UI。v2 では Flow 準拠に全面改修され、デザイン部署が並行して `design/v2/` を作成中）
5. `orchestration/tickets/T006-eng-render-quality.md`（未着手。v2 の issue に統合すること）
6. 画面の現状: `orchestration/artifacts/screens/v1-current-0{1,2,3}.png`。Flow の UI 参照: `brief/refs/01-layer-explode-ui.png`、`brief/refs/flow/*.png`

## 目的

Google Flow の全ツール（BRIEF-v2 §2 の Image / Video / Prompting / Experimental の約 37 個）の機能を、**切り替え式のツールとして STRATA に内包する**ための設計と実装計画を作ります。実装は Codex が **1 issue = 1 ブランチ = 1 worktree** で並列に行うため、それに最適化した issue 分解にしてください。

## 制約（設計に必ず反映すること）

- **生成 AI は内包しない。** AI 前提の機能は、ブラウザ内で決定的に動く手続き的な代替にする（シェーダー、Canvas2D、WebAudio、画像処理、手動ツール）。
  - `GeneratorProvider` インターフェースを置き、既定は無効にする。3D Face Swap は枠のみ。
- **ツールは切り替え式にする。**
  - 各ツールは `src/tools/<id>/` に閉じたモジュールとする。
  - 登録は `import.meta.glob('src/tools/*/manifest.ts')` などの**自動検出**にし、ツールを追加しても共有ファイルを触らない（並列 worktree でのマージ衝突を避けるため）。
  - 遅延読み込みにする。
  - ツール間ではプロジェクトとアセットを共有する。例: Image Extract でレイヤー化した素材を Parallax Poster や Shader Effects で使える。
- **共通基盤**として最低限、次の 8 つを設計する。
  1. ツールプラットフォーム（manifest の型、レジストリ、ツール切替、ルーティング・URL、ツールごとの状態の永続化）
  2. アセットライブラリ（画像・動画・音声・プロジェクト。IndexedDB。読み込み・D&D・Web カメラ）
  3. 既存のレイヤー / 3D エンジンの汎用化
  4. タイムライン・ループエンジン（v1 の位相関数を維持し、In / Loop / Out 区間とクリップのシーケンスに拡張）
  5. エフェクトパイプライン（GLSL のパスを積むスタック。Shader Effects / pixelBento / Weirdcore / Datamosh / Story Sketch などが共有）
  6. 書き出し（GIF の既存資産を汎用化。PNG 連番、WebM は MediaRecorder または WebCodecs、ZIP は Grid Architect など）
  7. UI シェル v2（Flow 準拠: ツールライブラリのギャラリー、ツールレール、フローティングパネル）
  8. QA フック（DEV 限定の `window.__strata` を拡張し、`openTool(id)` やツールごとの操作を追加）
- **v1 要件は退行させない。** 対象は Image Extract（既存エディタ）、3 テンプレート、GIF のループ、背景グリッド、ファインダー。
- **Codex の実行条件:**
  - `codex exec` で非対話・サンドボックス内で実行する。ネットワークは npm のみ可、ブラウザは起動できない。
  - 1 issue は **1 回の実行（目安 20〜60 分）で完結する大きさ**にする。
  - 検証は `npm run typecheck`、`npm test`（vitest）、`npm run build` が通ること。
  - 実 GPU での目視 QA は統括が `__strata` 経由で行う。各 issue にその QA 手順を書くこと。
- **並列性:**
  - 同じ wave の issue は**触るファイルが重ならない**ようにする。各 issue に「所有パス」を明記する。
  - 共有ファイル（`package.json`、共通型など）の変更は基盤 issue にまとめる。
- **UI の見た目はデザイン部署の `design/v2/` に従う。** UI 実装の issue は「design v2 の該当節に従う」と書き、依存に `DESIGN-v2` を入れる。
  - 機能やロジックの issue はデザインを待たずに着手できるように分ける。
- T006（ガラスの画質、Explode の構図、画像レリーフ、qa-browser.mjs の修正）を issue に取り込む。

## 成果物（`plans/` 配下）

1. **`plans/PLAN-v2.md`**（日本語）
   - §1 全体アーキテクチャ（図は ASCII または mermaid）、ディレクトリ構成、主要な型と API（`ToolManifest`、`ToolContext`、`Asset`、`EffectPass`、`Exporter`、`GeneratorProvider` などの TypeScript シグネチャ）
   - §2 共通基盤ごとの設計
   - §3 ツールごとの機能仕様。表として、ツール ID、アーキタイプ（UI レイアウト類型）、入力、操作、出力、手続き的な実装手段、依存する基盤、難易度を書く。
   - §4 wave 計画（依存 DAG、並列数、クリティカルパス）
   - §5 リスクと代替案
   - §6 QA 戦略（ユニットテスト、`__strata` フック、統括の実 GPU チェックリスト）
2. **`plans/issues.json`**: 機械可読の issue 一覧。統括がこれから GitHub issue と worktree を自動生成する。スキーマ:

```json
[
  {
    "key": "P01",
    "slug": "tool-platform-core",
    "title": "[platform] ツールプラットフォーム基盤（manifest/registry/切替）",
    "epic": "platform",
    "labels": ["epic:platform", "type:feature", "wave:1"],
    "wave": 1,
    "depends_on": [],
    "estimate": "M",
    "owner": "codex",
    "owned_paths": ["src/platform/**", "src/main.tsx"],
    "body": "## 目的\n...\n## 背景\n...\n## スコープ\n...\n## スコープ外\n...\n## 所有パス（このissueだけが変更してよい）\n...\n## 実装計画\n1. ...\n## 受け入れ基準\n- [ ] ...（テスト可能な形で）\n## QA（統括の実GPU確認）\n...\n## デザイン参照\n..."
  }
]
```

   - `key` は `P01`…（基盤）、`T01`…（ツール）、`Q01`…（品質・統合）とする。`depends_on` は key で書く。デザインへの依存は `"DESIGN-v2"` と書く。
   - `estimate` は S（〜20 分）、M（〜40 分）、L（〜60 分）。L を超える issue は分割する。
   - **粒度の目安は 30〜50 issue。** 近縁のツールは 1 issue に束ねてよい（例: pixelBento と Weirdcore のプリセット群）。ただし 1 issue 1 目的にする。
   - `body` は Codex がそれだけを読んで実装できるよう、**自己完結的に**書く（参照すべき既存ファイル名、型、関数名を具体的に）。
3. **`plans/WAVES.md`**: wave ごとの issue 一覧と並列実行の順番（統括の振り分け表）。

## 完了時の返答

日本語で次を返してください。

- issue の総数と、wave ごとの内訳
- クリティカルパス
- デザイン部署への要望（UI 類型ごとに必要な画面）
- 統括が判断すべき未決事項
