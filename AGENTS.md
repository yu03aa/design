# AGENTS.md — 組織とワークフロー

このリポジトリは部署ごとに git worktree を分けて管理する。すべてのエージェントは作業前にこのファイルと `brief/BRIEF.md` を読むこと。

## 部署

| 部署 | 担当 | ブランチ | worktree | 所有範囲（編集してよい場所） |
|---|---|---|---|---|
| 統括 (PM) | Cursor Agent | `main` | `/Users/yu24/orca/design` | `AGENTS.md`, `brief/`, `orchestration/` |
| プラン部署 | Claude（Opus） | `dept/planning` | `.worktrees/planning` | `plans/` のみ |
| デザイン部署 | Claude Sonnet | `dept/design` | `.worktrees/design` | `design/` のみ |
| エンジニア部署 | Codex | `dept/engineering`（統合）と issue ブランチ `feat/<番号>-<slug>` | `.worktrees/engineering` と `/Users/yu24/orca/workspaces/design/<番号>-<slug>` | `design/`・`brief/`・`plans/`・`AGENTS.md`・`orchestration/` 以外のすべて（`src/`, `public/`, `index.html`, `package.json`, 設定ファイル, `engineering/`） |

### v2 以降のワークスペース運用

- **1 issue = 1 ブランチ = 1 worktree。** エンジニアの issue ブランチは `dept/engineering` から切り、完了後に統括が PR 経由で `dept/engineering` に統合する。
- issue は GitHub（`yu03aa/design`）で管理する。プラン部署が実装計画を書き、Codex がそれに従って実装する。

## オーケストレーション（全工程に適用）

- すべての作業は `orchestration/tickets/` のチケットとして統括が起票し、`orchestration/bin/dispatch.sh` などで部署に振り分ける。チケットのない作業はしない。
- 状態は `orchestration/BOARD.md` で管理する。コミットは `orchestration/bin/commit.sh`（所有範囲チェック付き）、マージは `orchestration/bin/sync.sh` を使う。
- 詳細は `orchestration/README.md` を参照する。

## ルール

- 自部署の所有範囲以外は編集しない。
- **デザイン部署はデザインの作成と添削（レビュー）だけを行う。** コード（`src/` など）の作成・修正はしない。成果物は仕様書・トークン・モックアップ（SVG）・レビュー記録とする。
- **エンジニア部署は `design/` の仕様に従って実装する。** 見た目の判断を勝手に変えない。実装上の制約で変える場合や仕様に疑問がある場合は、`engineering/QUESTIONS.md` に理由と判断を記録する。
- コミット・マージ・push は統括だけが行う。各部署は作業ツリーの変更までにとどめる。
- 長時間動くプロセス（`npm run dev` など）は各部署で起動しない。dev サーバーは統括が常時起動している。

## 受け渡しフロー

1. 統括が `brief/` を更新する。
2. デザイン部署が `design/` に仕様・トークン・モックアップを作成する。
3. 統括が `dept/design` を `main` に、`main` を `dept/engineering` にマージする。
4. エンジニア部署が実装し、`npm run build` で検証する。作業記録は `engineering/LOG.md` に残す。
5. 統括が実装のスクリーンショットを取得し、デザイン部署が `design/reviews/R{nn}.md` で添削する。
6. エンジニア部署が添削を反映する（反映状況は `engineering/LOG.md` に記録する）。
7. 統括が `main` に統合する。

## `design/` の構成

```
design/
├── README.md         デザイン部署の目次
├── spec/             画面・コンポーネント・操作・モーションの仕様
├── tokens/           tokens.css（CSS 変数）/ tokens.json
├── mockups/          SVG モックアップ（1440×900 基準）
└── reviews/          実装の添削記録 R01.md, R02.md ...
```

## 開発サーバー

- エンジニア worktree で `npm run dev` を実行する（http://localhost:5173）。
