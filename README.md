# Feedstock Skill

**Turn your Feedstock sources into your own paper — in your agent.**
**Feedstock の情報源から、あなた向けの新聞を——あなたのエージェントの中で。**

Feedstock is a registry of quality, health-checked RSS **sources** (the data layer). This skill is the **curation layer** that runs inside your own agent (Claude Code, Claude Desktop, Cursor, …): it collects recent items, fetches article bodies on your side, ranks and filters by your rules, and formats a digest. The service never re-hosts article text — full-text fetching happens in your environment.

Feedstock は、審査と稼働確認を済ませた良質なRSS**情報源**のレジストリ（データ層）です。本スキルは、あなたのエージェントの中で動く**キュレーション層**：新着を集め、本文をあなたの側で取得し、あなたのルールで選別し、ダイジェストに整形します。サービスは記事本文を再ホストせず、全文取得は利用者の環境で行います。

---

## English

### What you get
Ask your agent for “today’s AI paper,” “this week’s brief,” a topic deep-dive, or “recommend feeds on X,” and the skill drives the whole flow: **collect → fetch → select → format → (optionally) deliver.**

### 1. Connect (once)
Register Feedstock as a remote MCP server and authorize in the browser:

```
claude mcp add --transport http feedstock https://feedstock.dev/api/mcp
```

A browser opens; sign in and approve, then return to your terminal. **No API key needed** — the connection uses OAuth. (For other agents, add the same URL as a remote MCP server: Claude Desktop → Connectors, Cursor/VS Code/Windsurf → their `mcp.json`.)

### 2. The tools your agent can call
- `find_feeds` — topic → quality feeds, with match reasons
- `preview_feed` / `preview_feeds` — recent items to judge a feed’s content
- `list_categories` — the controlled vocabulary, with definitions and counts
- `export_opml` — export selected sources as OPML

### 3. Make a digest
1. **Collect** — pass the sources you follow (`config.json` `sources`, or pick with `find_feeds`) to `preview_feeds` and get recent items.
2. **Select & fetch** — pick what matters. Use each item’s `summary` first; fetch full text only for the few that need a deeper read (`node scripts/fetch-article.mjs <url>`), politely and sparingly. If a fetch is blocked (403), fall back to the summary.
3. **Format** — follow `recipes/<recipe>.md` exactly (format + prompt). Output in the user’s language.
4. **Deliver (optional)** — post to Slack with `node scripts/deliver-slack.mjs "<text>"`.

### Customize (this is yours)
The data tools are fixed; **what you edit is the formatting and the fetch behavior**:
- **Tone, length, sections** → edit `recipes/morning.md` (or add `recipes/<name>.md`).
- **Which sources / how many** → `config.json` `sources` / `itemsPerSource`.
- **Fetch behavior** → `scripts/fetch-article.mjs` (dependency-free Node).

### Files
- `SKILL.md` — the skill manifest your agent reads.
- `recipes/*.md` — editable formatting recipes (`morning` / `brief` / `deepdive` / `recommend`).
- `scripts/*.mjs` — collect / fetch-article / deliver-slack (plain Node, no dependencies).
- `config.example.json` — copy to `config.json` and edit. Keep `config.json` out of version control.

> Scheduling (cron / GitHub Actions) and hosted delivery run on your side. Hosted scheduled delivery is planned for Feedstock Pro.

---

## 日本語

### できること
「今日のAI新聞」「今週の要点」「○○のテーマを深掘り」「○○のおすすめフィード」とエージェントに頼むと、**集める → 取得 → 選ぶ → 整形 →（任意で）配信**まで一気に進みます。

### 1. 接続（最初に1回）
Feedstock をリモート MCP サーバとして登録し、ブラウザで認可します。

```
claude mcp add --transport http feedstock https://feedstock.dev/api/mcp
```

ブラウザが開くのでログインして許可し、ターミナルに戻ります。**APIキーは不要**（OAuth で接続）。ほかのエージェントでも、同じ URL をリモート MCP サーバとして追加します（Claude Desktop はコネクタ、Cursor / VS Code / Windsurf は各 `mcp.json`）。

### 2. 使えるツール
- `find_feeds` … テーマから良質なフィードを、適合理由つきで返す
- `preview_feed` / `preview_feeds` … 直近の配信を見て中身を確かめる
- `list_categories` … 統制語彙と定義、件数を返す
- `export_opml` … 選んだ情報源を OPML で書き出す

### 3. ダイジェストを作る
1. **集める** … 追う情報源（`config.json` の `sources`、無ければ `find_feeds` で選ぶ）を `preview_feeds` に渡し、直近の配信を得る。
2. **選ぶ・取得** … 関心の高いものを選ぶ。まず各項目の `summary` を使い、深掘りが要るものだけ本文を取得（`node scripts/fetch-article.mjs <URL>`）。件数は絞り、礼儀よく。403 等で失敗したら `summary` にフォールバック。
3. **整形** … `recipes/<recipe>.md` の指示（書式＋プロンプト）にそのまま従う。出力は利用者の言語で。
4. **配信（任意）** … `node scripts/deliver-slack.mjs "<本文>"` で Slack へ。

### いじる（あなたの編集点）
データ取得のツールは固定で、**あなたが変えるのは整形と取得の好み**です。
- **文体・長さ・章立て** → `recipes/morning.md` を編集（新規に `recipes/<名前>.md` を足してもよい）。
- **どの情報源・何件** → `config.json` の `sources` / `itemsPerSource`。
- **本文取得の挙動** → `scripts/fetch-article.mjs`（依存ゼロの素の Node）。

### ファイル
- `SKILL.md` … エージェントが読むスキル定義。
- `recipes/*.md` … 編集できる整形レシピ（`morning` / `brief` / `deepdive` / `recommend`）。
- `scripts/*.mjs` … collect / fetch-article / deliver-slack（依存ゼロの Node）。
- `config.example.json` … `config.json` にコピーして編集。`config.json` はバージョン管理に含めない。

> 定期実行（cron / GitHub Actions）と配信は利用者の環境で。ホスト型のスケジュール配信は Feedstock Pro で提供予定です。
