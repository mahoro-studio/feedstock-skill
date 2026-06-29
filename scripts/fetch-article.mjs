#!/usr/bin/env node
// 記事URLの本文を「利用者の環境で」取得し、読めるテキストに整形して出力する。
// = 利用者自身の取得。Feedstock サービスは記事本文を再ホスト/保存しない（思想・著作権の安全側）。
// 依存ゼロ（素のNode）。簡易抽出なので、精度が要るなら各自で readability 等に差し替え可（リファレンス実装）。
const url = process.argv[2];
if (!url) {
  console.error("usage: node fetch-article.mjs <url>");
  process.exit(1);
}
const MAX = Number(process.env.MAX_CHARS || 6000);

function decode(s) {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
}
function htmlToText(html) {
  let h = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  // 本文らしい領域があれば優先（精度を上げたい場合の足がかり）
  const main = h.match(/<article[\s\S]*?<\/article>/i) || h.match(/<main[\s\S]*?<\/main>/i);
  if (main) h = main[0];
  h = h.replace(/<\/(p|div|li|h[1-6]|section|article|br)\s*>/gi, "\n").replace(/<[^>]+>/g, " ");
  return decode(h).replace(/[ \t ]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

try {
  const r = await fetch(url, {
    headers: { "user-agent": "FeedstockSkill/0.1 (+personal reading)", accept: "text/html,*/*" },
    redirect: "follow",
  });
  if (!r.ok) {
    console.error(`HTTP ${r.status}`);
    process.exit(1);
  }
  const text = htmlToText(await r.text());
  process.stdout.write(text.slice(0, MAX) + (text.length > MAX ? "\n…(truncated)" : "") + "\n");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
