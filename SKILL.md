---
name: feedstock
description: Turn your Feedstock source list into a personalized paper/digest. Use when the user asks for "今日のAI新聞 / morning paper", "今週の要点 / weekly brief", a topic deep-dive, or to summarize what's new across their followed RSS sources. Feedstock (the service) only supplies vetted sources; this skill does the curation — collecting recent items, fetching article bodies on your side, ranking/filtering by the user's rules, and formatting the digest.
---

# Feedstock — あなた向けの新聞をつくる Skill

Feedstock は「良質なRSS情報源だけのレジストリ（データ層）」。**キュレーションはここ（あなたのエージェント側）でやる**：
集める → 本文を取得 → ルールで選別 → 整形 → （任意で）配信。**記事本文はサービスに再ホストせず、この Skill が利用者の環境で直接取得する。**

## 設定（最初に1回）
`config.example.json` を `config.json` にコピーして編集（このディレクトリ直下）:
- `apiBase` … Feedstock API のベースURL（staging: `https://feedstock-staging.mahoro.workers.dev`）
- `apiKey` … `fdk_live_…`（アプリの Developers で発行）
- `sources` … 追う情報源の ID 配列（アプリの「情報源」→「書き出す」や `/v1/sources` で取得）
- `recipe` … 既定レシピ名（`morning` / `brief` / `deepdive`）
- `itemsPerSource` … ソースごとに集める直近件数（既定 8）

環境変数 `FEEDSTOCK_API_BASE` / `FEEDSTOCK_API_KEY` でも上書き可。

## 2つの使い方
- **発見**（「○○のおすすめフィード教えて」）→ `recipes/recommend.md` に従い、テーマを検索して**番号付きの表**で提案する。
- **ダイジェスト**（「今日のニュース／朝刊」）→ 下の手順で購読リストから新聞を作る。

## 出力のお作法（共通・CLIにもUXがある）
- 候補を並べるときは**必ず番号を振り、表で出す**（ユーザーが「1と3」で選べるように）。
- **専門用語をユーザーに出さない**：`OPML` `API` `feedUrl` `MCP` 等は内部用語。文面では「RSSリーダーに取り込めるファイル」「毎朝の新聞」など**やりたいこと**の言葉にする。
- 次の一手は手段でなく目的で提示（例:「気に入ったのをリーダーに取り込む？」「新聞にする？」）。

## 手順（ダイジェスト生成）
1. **集める**：`node scripts/collect.mjs` を実行。設定の各ソースの直近記事（source/title/link/date/summary）を新しい順の JSON で出力する。
2. **選ぶ＆本文取得**：レシピに沿って関心の高い記事を選ぶ。**まず collect の `summary`（RSS要約）を要約素材に使う**。さらに深掘りが要る記事だけ `node scripts/fetch-article.mjs <記事URL>` で本文を取得する（取得はこの環境で行う＝利用者の取得・礼儀として件数は絞る）。**本文取得が 403 等で失敗したら `summary` にフォールバック**（openai.com 等は本物のブラウザ以外を弾くため、どのUAでも取得不可。その場合は summary で十分な要約を書く）。
3. **整形**：`recipes/<recipe>.md` の指示（フォーマット＋プロンプト）に**そのまま従って**ダイジェストを書く。フォーマットを変えたい時はこの md を編集する（プロンプトもここ）。
4. **配信（任意）**：既定は本文をそのまま提示。Slack/メールに送るなら下の「配信」を参照（利用者側で配線）。

## カスタマイズ（ここがユーザーの編集点）
- **フォーマット/プロンプト** → `recipes/*.md` を編集（or 新しい `recipes/<名前>.md` を追加して `--recipe <名前>`）。
- **集め方/本文取得の挙動** → `scripts/collect.mjs` / `scripts/fetch-article.mjs` を編集（依存ゼロ・素のNode）。このSkillは「ラップ＋リファレンス実装」なので、丸ごと自分のルールに作り替えてよい。

## 定期実行（紹介のみ・このSkillはスケジューラを持たない）
利用者の環境で回す。例:
- **cron**（手元/サーバ）: `0 8 * * *  cd <repo> && node .claude/skills/feedstock/scripts/collect.mjs > /tmp/feed.json` → 続けてエージェント実行。
- **GitHub Actions**: `schedule: - cron: "0 23 * * *"`（UTC）で collect → 整形 → 配信。
- **Cloudflare Worker Cron**: 自前 Worker の `scheduled()` から叩く。
> ホスト型のスケジュール配信（Slack/メール）は Feedstock の Pro で将来提供予定。

## 配信（任意・利用者側で配線）
- **Slack**: 整形済みダイジェストを `node scripts/deliver-slack.mjs "<本文>"`（または `cat digest.md | SLACK_WEBHOOK=… node scripts/deliver-slack.mjs`）で Incoming Webhook へ投稿。
- **メール**: 任意の送信手段（Resend 等）に整形済みテキストを渡す。
本Skillは生成までを担当し、配信先の鍵（Webhook/API）は利用者が持つ。サービスは配信に関与しない。
