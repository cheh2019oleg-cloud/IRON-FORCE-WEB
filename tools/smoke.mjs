import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000");
assert(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local recovery server");
const inventory = JSON.parse(await readFile(new URL("../reference/assets.json", import.meta.url)));

for (const [file, expected] of Object.entries(inventory.files)) {
  const response = await fetch(new URL(file === "index.html" ? "/" : file, base));
  assert.equal(response.status, 200, file);
  const hash = createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex");
  assert.equal(hash, expected, file);
}
console.log(`${Object.keys(inventory.files).length} public files match their recovered checksums`);

async function check(path, status, body) {
  const response = await fetch(new URL("/api/v1/" + path, base));
  assert.equal(response.status, status, path);
  const value = await response.json();
  if (body) assert.deepEqual(value, body, path);
  return value;
}

await check("health", 200, { status: "ok" });
await check("ready", 503, { status: "configuration_required" });
await check("me", 200, { account: null });
await check("sync/pull", 401);
await check("sync/snapshot", 401);
await check("workouts", 401);
for (const catalog of ["exercises", "anatomy", "zero-equipment"]) {
  await check("catalog/" + catalog, 200);
}
console.log("Health, mail readiness, access checks, and three catalogs passed");
