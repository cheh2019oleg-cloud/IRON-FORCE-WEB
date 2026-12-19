import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";
import { Miniflare } from "miniflare";

// IRON VIDEO ROOM: YouTube Unlisted metadata only (no files, no paid
// services). Publishing is limited to the room owner / room coach; viewing
// is limited to current team members. Two-team isolation and immediate
// revocation on removal are verified here.
const root = new URL("../", import.meta.url);
const base = "https://iron-force-video.invalid";
const mail = [];
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30",
  modules: true,
  scriptPath: fileURLToPath(new URL("server/worker.mjs", root)),
  d1Databases: ["DB"],
  bindings: {
    IRON_REQUIRE_VERIFIED_EMAIL: "1",
    IRON_AGE_POLICY: "1",
    IRON_PUBLIC_ORIGIN: base,
  },
  serviceBindings: {
    IRON_MAIL: async (request) => {
      if (new URL(request.url).pathname === "/ready") return new Response(null, { status: 204 });
      mail.push(await request.json());
      return new Response(null, { status: 204 });
    },
  },
});

async function api(path, expected, { data, cookie, method } = {}) {
  const headers = {};
  const verb = method ?? (data ? "POST" : "GET");
  if (data) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD"].includes(verb)) headers.Origin = base;
  if (cookie) headers.Cookie = cookie;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: verb, headers, body: data ? JSON.stringify(data) : undefined,
  });
  const value = await result.json();
  assert.equal(result.status, expected, path + ": " + (value.error || value.status || result.status));
  return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
}
async function mailToken(email) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-verify="));
    const link = message?.text.match(/https:\/\/[^\s]+#account-verify=[a-f0-9]{64}/)?.[0];
    if (link) return new URL(link).hash.split("=")[1];
    await delay(25);
  }
  assert.fail("Local transport did not receive verify mail for " + email);
}

test("IRON VIDEO ROOM metadata, permissions and two-team isolation", async () => {
  try {
    const python = process.platform === "win32" ? "python" : "python3";
    const statements = JSON.parse(execFileSync(python, ["-c", `
from pathlib import Path
import sqlite3, json, sys
sql = ''
statements = []
for path in sys.argv[1:]:
    for line in Path(path).read_text().splitlines(keepends=True):
        sql += line
        if sqlite3.complete_statement(sql):
            statements.append(sql.strip())
            sql = ''
print(json.dumps(statements))
`, fileURLToPath(new URL("database/schema.sql", root))], { encoding: "utf8" }));
    const db = await runtime.getD1Database("DB");
    await db.batch(statements.map((sql) => db.prepare(sql)));

    const password = randomUUID();
    async function makeAccount(email, name, role, birthDate = "1994-05-01") {
      const input = { email, name, role, password, birthDate };
      await api("register", 201, { data: input });
      await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(email) } });
      const login = await api("login", 200, { data: input });
      return { ...input, id: login.value.account.id, cookie: login.cookie };
    }
    const X = await makeAccount("video-x@recovery.invalid", "Coach X", "coach");
    const Y = await makeAccount("video-y@recovery.invalid", "Coach Y", "coach");
    const A = await makeAccount("video-a@recovery.invalid", "Athlete A", "athlete");
    const B = await makeAccount("video-b@recovery.invalid", "Athlete B", "athlete");
    const C = await makeAccount("video-c@recovery.invalid", "Athlete C", "athlete");

    const RC = "room-center";
    const roomX = (await api(`${RC}/rooms`, 201, { cookie: X.cookie, data: { title: "Video Club X", slug: "video-club-x", accessMode: "private" } })).value;
    const roomY = (await api(`${RC}/rooms`, 201, { cookie: Y.cookie, data: { title: "Video Club Y", slug: "video-club-y", accessMode: "private" } })).value;
    await api(`${RC}/join`, 200, { cookie: A.cookie, data: { code: roomX.legacyInvite } });
    await api(`${RC}/join`, 200, { cookie: B.cookie, data: { code: roomY.legacyInvite } });
    const VX = `${RC}/rooms/${roomX.room.id}/videos`;
    const VY = `${RC}/rooms/${roomY.room.id}/videos`;

    // Isolation before any publishing: other-team coach, foreign athlete and
    // outsider learn nothing (404), team member sees an empty list.
    await api(VX, 404, { cookie: Y.cookie });
    await api(VX, 404, { cookie: B.cookie });
    await api(VX, 404, { cookie: C.cookie });
    assert.deepEqual((await api(VX, 200, { cookie: A.cookie })).value.videos, []);
    await api(VX, 403, { cookie: A.cookie, data: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Athlete attempt" } });
    console.log("1 two-team isolation + athlete publish rejection passed");

    // URL forms: watch, youtu.be, Shorts, bare ID, nocookie embed.
    const v1 = (await api(VX, 201, { cookie: X.cookie, data: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s", title: "Squat technique", description: "First video", category: "technique", durationSec: 125 } })).value;
    assert.equal(v1.youtubeId, "dQw4w9WgXcQ");
    const v2 = (await api(VX, 201, { cookie: X.cookie, data: { youtubeUrl: "https://youtu.be/abcdefghijk?si=share", title: "Warmup", category: "warmup", pinned: true } })).value;
    assert.equal(v2.youtubeId, "abcdefghijk");
    const v3 = (await api(VX, 201, { cookie: X.cookie, data: { youtubeUrl: "https://www.youtube.com/shorts/1234567890_", title: "Short drill", category: "technique", durationSec: 30 } })).value;
    assert.equal(v3.youtubeId, "1234567890_");
    const row = await db.prepare("SELECT youtube_id,coach_id,room_id FROM room_videos WHERE id=?").bind(v1.videoId).first();
    assert.equal(row.youtube_id, "dQw4w9WgXcQ");
    assert.equal(row.coach_id, X.id);
    assert.equal(row.room_id, roomX.room.id);
    console.log("2 URL parsing + metadata storage passed");

    // Rejected inputs: foreign hosts, HTML/iframe, malformed ids.
    for (const bad of [
      "https://vimeo.com/123456789",
      "https://evil-youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch",
      "dQw4w9WgXc",
      '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>',
      "not a url at all",
    ]) {
      await api(VX, 400, { cookie: X.cookie, data: { youtubeUrl: bad, title: "Bad" } });
    }
    await api(VX, 400, { cookie: X.cookie, data: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "" } });
    await api(VX, 400, { cookie: X.cookie, data: { youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Bad duration", durationSec: 90000 } });
    console.log("3 invalid URL/title/duration rejection passed");

    // Listing: pinned first for members; search and category filters.
    const list = (await api(VX, 200, { cookie: A.cookie })).value.videos;
    assert.equal(list.length, 3);
    assert.equal(list[0].id, v2.videoId, "pinned video sorts first");
    assert.equal(list[0].youtubeId, "abcdefghijk");
    assert.equal(list.find((v) => v.id === v1.videoId).durationSec, 125);
    const byQuery = (await api(`${VX}?q=squat`, 200, { cookie: A.cookie })).value.videos;
    assert.deepEqual(byQuery.map((v) => v.id), [v1.videoId]);
    const byCategory = (await api(`${VX}?category=technique`, 200, { cookie: A.cookie })).value.videos;
    assert.equal(byCategory.length, 2);
    console.log("4 member listing, pinned order, search/category passed");

    // Edit + pin by owner; athlete and assistant cannot publish/edit.
    await api(`${RC}/rooms/${roomX.room.id}/members/${A.id}/role`, 200, { cookie: X.cookie, data: { role: "assistant" } });
    await api(`${VX}/${v1.videoId}`, 403, { cookie: A.cookie, method: "PUT", data: { title: "Hijack" } });
    await api(`${VX}/${v1.videoId}`, 403, { cookie: A.cookie, method: "DELETE" });
    await api(`${VX}/${v1.videoId}`, 200, { cookie: X.cookie, method: "PUT", data: { title: "Squat technique v2", pinned: true, durationSec: 136 } });
    const afterEdit = (await api(VX, 200, { cookie: X.cookie })).value.videos;
    assert.equal(afterEdit.find((v) => v.id === v1.videoId).title, "Squat technique v2");
    assert.equal(afterEdit.find((v) => v.id === v1.videoId).durationSec, 136);
    console.log("5 assistant rejection + owner edit/pin passed");

    // Second team works independently; a room coach (non-owner) may publish.
    await api(`${RC}/rooms/${roomY.room.id}/members/${B.id}/role`, 200, { cookie: Y.cookie, data: { role: "coach" } });
    const vy = (await api(VY, 201, { cookie: B.cookie, data: { youtubeUrl: "1234567890A", title: "Team Y video", category: "drills" } })).value;
    assert.ok(vy.videoId);
    assert.equal((await api(VY, 200, { cookie: B.cookie })).value.videos.length, 1);
    await api(VY, 404, { cookie: A.cookie });
    await api(`${VY}/${v1.videoId}`, 404, { cookie: X.cookie, method: "PUT", data: { title: "cross-room" } });
    console.log("6 second team + room-coach publish + cross-room guard passed");

    // Delete: owner only, metadata row gone (YouTube original untouched).
    await api(`${VX}/${v3.videoId}`, 200, { cookie: X.cookie, method: "DELETE" });
    assert.ok(!(await api(VX, 200, { cookie: X.cookie })).value.videos.some((v) => v.id === v3.videoId));

    // Removal revokes video access immediately.
    await api(`${RC}/rooms/${roomX.room.id}/members/${A.id}/remove`, 200, { cookie: X.cookie, data: {} });
    await api(VX, 404, { cookie: A.cookie });
    console.log("7 delete + immediate revocation on removal passed");
  } finally {
    await runtime.dispose();
  }
});
