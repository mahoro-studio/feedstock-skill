#!/usr/bin/env node
// 整形済みダイジェスト（標準入力 or 第1引数）を Slack Incoming Webhook に投稿する。
// 配信先の鍵は利用者が持つ（サービスは配信に関与しない）。
// 例: node scripts/digest を整形→ `node scripts/deliver-slack.mjs "$(cat digest.md)"`
//     または echo/パイプ: cat digest.md | SLACK_WEBHOOK=https://hooks.slack.com/... node scripts/deliver-slack.mjs
const hook = process.env.SLACK_WEBHOOK;
if (!hook) {
  console.error("SLACK_WEBHOOK env が必要です（Slack の Incoming Webhook URL）。");
  process.exit(1);
}
let text = process.argv[2];
if (!text) {
  text = await new Promise((resolve) => {
    let s = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (d) => (s += d));
    process.stdin.on("end", () => resolve(s));
  });
}
text = (text || "").trim();
if (!text) {
  console.error("投稿テキストが空です（第1引数 か 標準入力で渡してください）。");
  process.exit(1);
}
try {
  const r = await fetch(hook, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, 39000) }), // Slack の本文上限に配慮
  });
  if (!r.ok) {
    console.error(`Slack: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exit(1);
  }
  console.log("Slack に投稿しました。");
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
