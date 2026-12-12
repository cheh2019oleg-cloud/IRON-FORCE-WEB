import assert from "node:assert/strict";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const source = new URL("../public/", import.meta.url);
const target = new URL("../.release/public/", import.meta.url);
const endpoint = "https://broadsai.pp.ua";
const template = await readFile(new URL("index.html", source), "utf8");

// Rebuild only this generated directory. The tracked preview assets are untouched.
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });
await writeFile(new URL("index.html", target),
  template.replace("<html ", '<html data-iron-release="production" '),
);
await writeFile(new URL("robots.txt", target), [
  "User-agent: *",
  "Disallow: /dashboard",
  "Disallow: /api/",
  "Sitemap: " + endpoint + "/sitemap.xml",
  "",
].join("\n"));
await writeFile(new URL("_headers", target), [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  X-Frame-Options: DENY",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "",
  "/dashboard",
  "  X-Robots-Tag: noindex, nofollow",
  "",
  "/dashboard/*",
  "  X-Robots-Tag: noindex, nofollow",
  "",
  "/api/*",
  "  X-Robots-Tag: noindex, nofollow",
  "",
].join("\n"));
const pages = ["/", "/privacy", "/terms", "/help", "/community-rules", "/delete-account"];
await writeFile(new URL("sitemap.xml", target), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map((page) => "  <url><loc>" + endpoint + page + "</loc></url>"),
  "</urlset>",
  "",
].join("\n"));
console.log("Prepared public WEB release assets for " + endpoint);
