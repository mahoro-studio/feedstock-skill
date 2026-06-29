#!/usr/bin/env node
// 利用者の Feedstock リスト（config.json の sources）から直近記事を集める。
// 出力: 新しい順の JSON 配列 [{ source, sourceId, title, link, date, summary }]。
// データ層（/v1 API）から「素材」を引くだけ。選別・整形は SKILL.md の手順でエージェントが行う。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
function loadConfig() {
  try {
    return JSON.parse(readFileSync(join(here, "..", "config.json"), "utf8"));
  } catch {
    return {};
  }
}
const cfg = loadConfig();
const BASE = (process.env.FEEDSTOCK_API_BASE || cfg.apiBase || "https://feedstock.dev").replace(/\/$/, "");
const KEY = process.env.FEEDSTOCK_API_KEY || cfg.apiKey;
const N = Number(process.env.ITEMS || cfg.itemsPerSource || 8);
const sources = Array.isArray(cfg.sources) ? cfg.sources : [];

if (!KEY || String(KEY).includes("xxx")) {
  console.error("[feedstock] config.json の apiKey を設定してください（アプリの Developers で発行）。");
  process.exit(1);
}
if (!sources.length) {
  console.error("[feedstock] config.json の sources に情報源ID（例: [412,7,50]）を入れてください。");
  process.exit(1);
}

const headers = { authorization: `Bearer ${KEY}` };
const out = [];
for (const id of sources) {
  try {
    const r = await fetch(`${BASE}/v1/sources/${id}?items=${N}`, { headers });
    if (!r.ok) {
      console.error(`[feedstock] source ${id}: HTTP ${r.status}${r.status === 401 ? "（APIキーを確認）" : ""}`);
      continue;
    }
    const s = await r.json();
    for (const it of s.recentItems || []) {
      out.push({ source: s.publisher || s.title, sourceId: id, title: it.title, link: it.link, date: it.publishedAt, summary: it.summary ?? null });
    }
  } catch (e) {
    console.error(`[feedstock] source ${id}: ${e.message}`);
  }
}
out.sort((a, b) => (Date.parse(b.date || 0) || 0) - (Date.parse(a.date || 0) || 0));
process.stdout.write(JSON.stringify(out, null, 2) + "\n");
