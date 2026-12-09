import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("public/index.html", root), "utf8");
const robots = await readFile(new URL("public/robots.txt", root), "utf8");
const sitemap = await readFile(new URL("public/sitemap.xml", root), "utf8");

for (const meta of [
  'property="og:type"',
  'property="og:title"',
  'property="og:image"',
  'name="twitter:card"',
  'type="application/ld+json"',
  'rel="canonical"',
]) assert.ok(html.includes(meta), `Missing public metadata: ${meta}`);
assert.ok(html.includes('<meta name="robots" content="index,follow">'), "Public index must allow indexing");
assert.ok(robots.includes("Disallow: /dashboard"), "Private dashboard must be disallowed");
assert.ok(robots.includes("Disallow: /api/"), "Private API must be disallowed");
assert.ok(robots.includes("Sitemap: https://broadsai.pp.ua/sitemap.xml"), "Public sitemap must be declared");
for (const path of ["/", "/privacy", "/terms", "/help", "/community-rules"]) {
  assert.ok(sitemap.includes(`https://broadsai.pp.ua${path}`), `Sitemap missing ${path}`);
}
console.log("Public metadata, robots and sitemap checks passed");
