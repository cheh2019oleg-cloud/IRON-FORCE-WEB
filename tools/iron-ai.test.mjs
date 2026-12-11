import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { Miniflare } from "miniflare";

const root = new URL("../", import.meta.url);
const base = "https://iron-force-recovery.invalid";

async function setup(mode) {
  const runtime = new Miniflare({
    compatibilityDate: "2026-07-30",
    modules: true,
    scriptPath: fileURLToPath(new URL(mode === "off" ? "tools/worker-iron-ai-fixture.mjs" : "tools/worker-iron-ai-fixture.mjs", root)),
    d1Databases: ["DB"],
    bindings: {
      IRON_REQUIRE_VERIFIED_EMAIL: "0",
      IRON_PUBLIC_ORIGIN: base,
      IRON_AI_DAILY_LIMIT: "100",
      ...(mode === "off" ? { IRON_AI_FIXTURE_MODE: "off" } : {}),
    },
    serviceBindings: {
      IRON_MAIL: async (request) => new URL(request.url).pathname === "/ready" ? new Response(null, { status: 204 }) : new Response(null, { status: 204 }),
    },
  });
  const statements = JSON.parse(execFileSync("python3", ["-c", `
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
  async function api(path, expected, { data, cookie, method } = {}) {
    const verb = method ?? (data ? "POST" : "GET");
    const headers = { Origin: base };
    if (data) headers["Content-Type"] = "application/json";
    if (cookie) headers.Cookie = cookie;
    const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
      method: verb, headers, body: data ? JSON.stringify(data) : undefined,
    });
    const value = await result.json().catch(() => ({}));
    assert.equal(result.status, expected, path + ": " + JSON.stringify(value).slice(0, 300));
    return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
  }
  const password = randomUUID();
  const athlete = { email: "ai-athlete@recovery.invalid", name: "AI Athlete", role: "athlete", password };
  const other = { email: "ai-other@recovery.invalid", name: "AI Other", role: "athlete", password };
  const coach = { email: "ai-coach@recovery.invalid", name: "AI Coach", role: "coach", password };
  await api("register", 201, { data: athlete });
  await api("register", 201, { data: other });
  await api("register", 201, { data: coach });
  const web = await api("login", 200, { data: athlete });
  const otherWeb = await api("login", 200, { data: other });
  const coachWeb = await api("login", 200, { data: coach });
  return { runtime, db, api, web, otherWeb, coachWeb, athlete, coach };
}

test("iron ai autonomous flow with model, safety and coach protection", async () => {
  const { runtime, db, api, web, otherWeb, coachWeb } = await setup("model");
  try {
    const unauth = await api("ai/status", 401);
    assert.equal(unauth.value.error, "unauthorized");

    const status = await api("ai/status", 200, { cookie: web.cookie });
    assert.equal(status.value.status.available, true);
    assert.match(status.value.status.model, /qwen|llama/);

    await api("training/profile", 200, { cookie: web.cookie, method: "PUT", data: { goal: "strength", level: "beginner", equipment: "bodyweight" } });

    const fatlossNoAge = await api("ai/settings", 403, { cookie: web.cookie, method: "PUT", data: { goal: "fatloss", level: "beginner", inventory: ["none"], limitations: "", daysPerWeek: 3, minutes: 30, birthYear: null } });
    assert.equal(fatlossNoAge.value.error, "age_required");

    const settings = await api("ai/settings", 200, { cookie: web.cookie, method: "PUT", data: { goal: "strength", level: "beginner", inventory: ["none", "bottles"], limitations: "коліно", daysPerWeek: 3, minutes: 30, birthYear: 1990 } });
    assert.equal(settings.value.settings.configured, true);
    assert.equal(settings.value.settings.birthYear, 1990);

    const program = await api("ai/program", 201, { cookie: web.cookie, data: { days: 30 } });
    assert.equal(program.value.program.plan.weeks.length, 4);
    const catalog = await api("catalog/exercises?locale=uk", 200);
    const catalogIds = new Set((catalog.value.exercises ?? []).map((item) => item.id));
    assert.ok(catalogIds.size >= 70);
    for (const week of program.value.program.plan.weeks) {
      assert.equal(week.sessions.length, 3);
      for (const session of week.sessions) {
        assert.ok(session.items.length >= 4 && session.items.length <= 6);
        for (const item of session.items) {
          assert.ok(catalogIds.has(item.exercise), item.exercise);
          assert.ok(item.sets <= 4, "beginner sets cap");
          assert.ok(item.rest >= 30);
        }
      }
    }

    const overview = await api("ai/overview", 200, { cookie: web.cookie });
    assert.equal(overview.value.mode, "autonomous");
    assert.equal(overview.value.today.source, "program");
    assert.equal(overview.value.age >= 18, true);

    const chat = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "Склади мені тренування на сьогодні", locale: "uk" } });
    assert.equal(chat.value.engine, "rules", "structured today intent uses the sport engine without model latency");
    assert.ok(chat.value.workout, "today reply carries a structured workout for the start button");
    assert.ok(chat.value.workout.items.length >= 4);
    assert.match(chat.value.reply, /Сьогоднішнє тренування/);
    assert.match(chat.value.reply, /— \d+×\d+/);
    assert.ok(chat.value.chatId);

    const openChat = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "Поясни техніку присідань для початківця", locale: "uk" } });
    assert.equal(openChat.value.engine, "model");
    assert.match(openChat.value.reply, /fake-model/);

    const increase = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "Чи потрібно мені збільшити навантаження?", locale: "uk" } });
    assert.equal(increase.value.safety, undefined, "збільшити must not be mistaken for біль");

    const streamResponse = await runtime.dispatchFetch(base + "/api/v1/ai/chat/stream", {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json", Cookie: web.cookie },
      body: JSON.stringify({ message: "Розкажи коротко про користь розминки", locale: "uk" }),
    });
    assert.equal(streamResponse.status, 200);
    const streamText = await streamResponse.text();
    assert.match(streamText, /"type":"delta"/);
    assert.match(streamText, /"type":"done"/);
    assert.match(streamText, /fake-model/);

    const leaked = await chat.value, again = await api("ai/chats/" + leaked.chatId, 200, { cookie: web.cookie });
    assert.ok(again.value.messages.length >= 2);
    await api("ai/chats/" + leaked.chatId, 404, { cookie: otherWeb.cookie });

    const banned = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "FAILMODEL дай пораду", locale: "uk" } });
    assert.equal(banned.value.engine, "rules");
    assert.doesNotMatch(banned.value.reply, /через біль, це нормально/);

    const pain = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "У мене гострий біль у коліні", locale: "uk" } });
    assert.equal(pain.value.engine, "rules");
    assert.equal(pain.value.safety, "pain");
    assert.match(pain.value.reply, /не тренуйтеся через біль|лікаря/);

    const recovery = await api("ai/recovery", 200, { cookie: web.cookie, data: { wellbeing: 2, sleepMinutes: 360, soreness: 2 } });
    assert.ok(["rest", "light", "full"].includes(recovery.value.recovery.recommendation));

    const completed = await api("ai/program/complete", 201, { cookie: web.cookie, data: { minutes: 25, date: "2026-12-11", exertion: 9 } });
    assert.equal(completed.value.adjustment, "deload_next");
    assert.equal(completed.value.program.plan.adjustments.length, 1);

    // coach mode: direct assignment rows
    const athleteId = web.value.account.id;
    const coachId = coachWeb.value.account.id;
    const roomId = randomUUID();
    await db.prepare("INSERT INTO rooms VALUES (?,?,?,?,?,'orange',0)").bind(roomId, coachId, "AI Room", "", "invite-ai").run();
    await db.prepare("INSERT INTO room_members VALUES (?,?)").bind(roomId, athleteId).run();
    await db.prepare("INSERT INTO plan_assignments VALUES (?,?,?,?,?,?,?)").bind(randomUUID(), athleteId, coachId, roomId, "Coach plan", JSON.stringify([{ exercise: "squat", sets: 2, reps: 8, rest: 60 }]), Date.now()).run();

    const coachOverview = await api("ai/overview", 200, { cookie: web.cookie });
    assert.equal(coachOverview.value.mode, "coach");
    assert.equal(coachOverview.value.today.source, "coach");
    await api("ai/program", 409, { cookie: web.cookie, data: { days: 7 } });
    const protectedChat = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "Зміни програму тренера на легшу", locale: "uk" } });
    assert.equal(protectedChat.value.safety, "coach_program_protected");

    const coachView = await api("ai/overview", 200, { cookie: coachWeb.cookie });
    assert.equal(coachView.value.mode, "coach");

    await api("ai/data", 200, { cookie: web.cookie, method: "DELETE" });
    const chatsAfter = await api("ai/chats", 200, { cookie: web.cookie });
    assert.equal(chatsAfter.value.chats.length, 0);
  } finally {
    await runtime.dispose();
  }
});

test("iron ai falls back to deterministic rules without model binding", async () => {
  const { runtime, api, web } = await setup("off");
  try {
    const status = await api("ai/status", 200, { cookie: web.cookie });
    assert.equal(status.value.status.available, false);
    const chat = await api("ai/chat", 200, { cookie: web.cookie, data: { message: "Підбери вправи без обладнання", locale: "uk" } });
    assert.equal(chat.value.engine, "rules");
    assert.match(chat.value.reply, /ZERO EQUIPMENT/);
  } finally {
    await runtime.dispose();
  }
});
