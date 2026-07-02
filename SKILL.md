---
name: feedstock
description: Turn your Feedstock source list into a personalized paper/digest. Use when the user asks for "今日のAI新聞 / morning paper", "今週の要点 / weekly brief", a topic deep-dive, or to summarize what's new across their followed RSS sources. Feedstock (the service) only supplies vetted sources; this skill does the curation — collecting recent items via the Feedstock MCP, fetching article bodies on your side, ranking/filtering by the user's rules, and formatting the digest.
---

# Feedstock — あなた向けの新聞をつくる Skill

Feedstock は「良質なRSS情報源だけのレジストリ（データ層）」。素材はここから引き、**キュレーション（選別・要約・整形）はあなたのエージェント側**でやる。**記事本文はサービスに再ホストせず、この Skill が利用者の環境で直接取得する。**

役割分担（これがこの Skill の設計）:
- **探す・集める**（データ）→ Feedstock の **MCP ツール**（OAuth接続）で取る。ここは固定。
- **本文を取りに行く**（Web）→ **あなたの環境で取得**（このSkill / エージェント）。
- **整形する**（新聞化）→ `recipes/*.md`。**← あなたの編集点。**

## 準備（最初に1回・OAuth）
Feedstock の MCP をエージェントに登録し、ブラウザで認可する:
```
claude mcp add --transport http feedstock https://feedstock-staging.mahoro.workers.dev/api/mcp
```
初回だけブラウザが開くので、ログイン → 許可。終わると CLI に戻って使えるようになる。**APIキーは不要**（OAuth で動く）。
> スクリプト/cron などの非対話利用（APIキー方式）は今後提供予定。**いまは OAuth（MCP）が既定**。

## 使う道具（MCP ツール）
- `find_feeds` … テーマから良質ソースを探す（発見）
- `preview_feed` / `preview_feeds` … 指定ソースの直近記事を取得（＝集める素材。全文は含まない）
- `list_categories` … カテゴリ把握　/　`export_opml` … RSSリーダー取り込み用の書き出し

## 2つの使い方
- **発見**（「○○のおすすめフィード教えて」）→ `recipes/recommend.md` に従い、`find_feeds` で探して**番号付きの表**で提案する。
- **ダイジェスト**（「今日のニュース／朝刊」）→ 下の手順で購読リストから新聞を作る。

## 出力のお作法（共通）
- 候補を並べるときは**必ず番号を振り、表で出す**（ユーザーが「1と3」で選べるように）。
- **専門用語をユーザーに出さない**：`OPML` `API` `MCP` `feedUrl` 等は内部用語。文面では「RSSリーダーに取り込めるファイル」「毎朝の新聞」など**やりたいこと**の言葉にする。
- 次の一手は手段でなく目的で提示（例:「気に入ったのをリーダーに取り込む？」「新聞にする？」）。

## 手順（ダイジェスト生成）
1. **集める**：追うソースID（`config.json` の `sources`。無ければ `find_feeds` で選ぶ）を `preview_feeds` に渡し、各ソースの直近記事（title/link/date/summary）を得る。
2. **選ぶ＆本文取得**：レシピに沿って関心の高い記事を選ぶ。**まず `summary`（RSS要約）を要約素材に使う**。さらに深掘りが要る記事だけ本文を取得する（エージェントの取得能力、または `node scripts/fetch-article.mjs <記事URL>`）。取得はこの環境で行う＝利用者の取得・礼儀として件数は絞る。**本文取得が 403 等で失敗したら `summary` にフォールバック**（openai.com 等は本物のブラウザ以外を弾くため、その場合は summary で十分な要約を書く）。
3. **整形**：`recipes/<recipe>.md` の指示（フォーマット＋プロンプト）に**そのまま従って**ダイジェストを書く。
4. **配信（任意）**：既定は本文をそのまま提示。Slack に送るなら下の「配信」を参照（利用者側で配線）。

## いじり方（あなたの編集点・例）
道具（MCP・本文取得）は固定。**あなたが変えるのは「整形」と「取得の好み」**：
- **文体・長さ・章立てを変える** → `recipes/morning.md` を編集（書式もプロンプトもここ）。例：「各記事を1行→3行に」「絵文字なし・硬めの文体」「日本語のみ」。
- **新しい新聞を足す** → `recipes/weekly-ja.md` のように新規作成し、手順3でそれを指定（`--recipe weekly-ja` 相当）。
- **どのソース・何件集めるか** → `config.json` の `sources` / `itemsPerSource` を調整。
- **本文取得の挙動**（どれを深掘りするか・礼儀）→ `scripts/fetch-article.mjs` を編集（依存ゼロの素の Node）。

## 定期実行（紹介のみ・このSkillはスケジューラを持たない）
利用者の環境で回す。例: cron / GitHub Actions / 自前 Worker から上の手順を起動する。
> ホスト型のスケジュール配信（Slack/メール）は Feedstock の Pro で将来提供予定。

## 配信（任意・利用者側で配線）
- **Slack**: 整形済みダイジェストを `node scripts/deliver-slack.mjs "<本文>"`（または `cat digest.md | SLACK_WEBHOOK=… node scripts/deliver-slack.mjs`）で Incoming Webhook へ投稿。
- **メール**: 任意の送信手段（Resend 等）に整形済みテキストを渡す。
本Skillは生成までを担当し、配信先の鍵（Webhook/API）は利用者が持つ。サービスは配信に関与しない。
