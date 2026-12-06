import assert from "node:assert/strict";
import { chromium } from "playwright-core";

async function checkAnatomy(page) {
  const section = page.locator("#iron-anatomy");
  await section.locator("summary").click();
  await section.getByRole("button", { name: "The anatomy of movement and muscle engagement." }).first().click();
  const model = section.locator(".anatomy-tools");
  const canvas = model.locator("canvas");
  await canvas.waitFor();
  await model.getByRole("button", { name: "Side", exact: true }).click();
  assert.equal(await model.getByLabel("Rotate model").inputValue(), "90");
  await model.getByRole("button", { name: "Skeletal view" }).click();
  await model.getByRole("button", { name: "Skeletal view", pressed: true }).waitFor();
  await model.locator("select").selectOption("bridge");
  await model.getByRole("button", { name: "Animate exercise" }).click();
  await model.getByLabel("Animation speed").waitFor();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const bounds = await canvas.boundingBox();
    assert.ok(bounds && bounds.width > 100 && bounds.height > 100);
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
  }
  await model.getByRole("button", { name: "Animate exercise", pressed: true }).click();
}

async function checkZeroEquipment(page, origin) {
  await page.goto(origin.href);
  const circuit = page.locator("#zero .zero-details");
  await circuit.locator("summary").click();
  assert.ok(await circuit.locator(".functional-list li").count() > 0);
  await page.clock.install();
  const time = circuit.locator("output");
  const initial = await time.innerText();
  await circuit.getByRole("button", { name: "Start timer" }).click();
  await page.clock.runFor(1_250);
  assert.notEqual(await time.innerText(), initial);
  await circuit.getByRole("button", { name: "Pause", exact: true }).click();
  const paused = await time.innerText();
  await page.clock.runFor(1_250);
  assert.equal(await time.innerText(), paused);
  await circuit.getByRole("button", { name: "Count a round" }).click();
  await circuit.getByText("Rounds: 1", { exact: true }).waitFor();
  await circuit.getByRole("button", { name: "Reset", exact: true }).click();
  await circuit.getByText("Rounds: 0", { exact: true }).waitFor();
  assert.equal(await time.innerText(), initial);
}

export async function checkAthleteFlow(api, db, { web, otherWeb, origin }) {
  const athlete = web.value.account.id;
  await db.prepare(`WITH RECURSIVE history(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM history WHERE n<101)
    INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at)
    SELECT 'old-workout-' || n,?,'Archived workout',20,'2020-01-01',n FROM history`).bind(athlete).run();

  const today = new Date().toISOString().slice(0, 10);
  const { workouts, summary } = (await api("workouts", 200, { cookie: web.cookie })).value;
  assert.equal(workouts.length, 100);
  assert.ok(summary.sessions > workouts.length);
  assert.ok(summary.minutes > workouts.reduce((total, workout) => total + workout.minutes, 0));
  const { days } = (await api("training/analytics", 200, { cookie: web.cookie })).value;
  const todayBefore = days.find(({ day }) => day === today) ?? { minutes: 0, sessions: 0 };

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

  try {
    await page.context().addCookies([{ name: "iron_session", value: web.cookie.split("=")[1], url: origin.href }]);
    await page.goto(new URL("/dashboard", origin).href);
    await page.locator(".select-language select").selectOption("en");
    const metrics = page.locator(".metrics strong");
    await metrics.getByText(String(summary.sessions), { exact: true }).waitFor();
    await metrics.getByText(String(summary.minutes), { exact: true }).waitFor();

    const plan = page.locator("#training-builder");
    await plan.locator("summary").click();
    const builder = plan.locator("form").first();
    await builder.getByLabel("Program name").fill("Athlete browser plan");
    await builder.getByLabel("Exercise").selectOption("squat");
    await builder.getByLabel("Reps").fill("12");
    await builder.getByRole("button", { name: "Save" }).click();

    const initialPlan = plan.getByRole("article").filter({ has: page.getByRole("heading", { name: "Athlete browser plan", exact: true }) });
    await initialPlan.getByRole("button", { name: "Edit", exact: true }).click();
    const planName = "Athlete browser plan revised";
    await builder.getByLabel("Program name").fill(planName);
    await builder.getByRole("button", { name: "Save" }).click();

    const savedPlan = plan.getByRole("article").filter({ has: page.getByRole("heading", { name: planName, exact: true }) });
    async function logCompletion(minutes) {
      await savedPlan.getByRole("button", { name: "Log completion" }).click();
      const form = plan.getByRole("form", { name: "Log completion" });
      await form.locator("input[name=date]").fill(today);
      await form.locator("input[name=minutes]").fill(String(minutes));
      await form.getByRole("button", { name: "Save" }).click();
      await form.waitFor({ state: "hidden" });
    }
    await logCompletion(37);
    await logCompletion(55);

    const entry = page.locator(".workout-title strong").getByText(planName, { exact: true });
    await entry.waitFor();
    assert.equal(await entry.count(), 1);
    await metrics.getByText(String(summary.sessions + 1), { exact: true }).waitFor();
    await metrics.getByText(String(summary.minutes + 37), { exact: true }).waitFor();

    const load = page.locator("#athlete-load");
    await load.locator("summary").click();
    await load.locator("select").first().selectOption({ label: planName });
    await load.locator("select[name=exerciseId]").selectOption("squat");
    await load.locator("input[name=reps]").fill("12");
    await load.locator("input[name=weight]").fill("30.5");
    await load.locator("form button.primary").click();
    await load.locator(".functional-list").getByText(/12 × 30\.5/).waitFor();

    const nutrition = page.locator("#nutrition");
    await nutrition.locator("summary").click();
    await nutrition.locator("input[type=date]").fill(today);
    const meal = "Athlete browser meal";
    for (const [field, value] of Object.entries({ title: meal, kcal: 380, proteinGrams: 23, carbGrams: 41, fatGrams: 12 })) {
      await nutrition.locator("input[name=" + field + "]").fill(String(value));
    }
    await nutrition.locator("form button.primary").click();
    await nutrition.locator(".functional-list").getByText(meal, { exact: true }).waitFor();

    const analytics = page.locator("#training-analytics");
    await analytics.locator("summary").click();
    await analytics.locator("tbody tr").first().waitFor();
    const rowForToday = (await api("training/analytics", 200, { cookie: web.cookie })).value.days.find(({ day }) => day === today);
    assert.equal(rowForToday.sessions, todayBefore.sessions + 1);
    assert.equal(rowForToday.minutes, todayBefore.minutes + 37);

    const eco = page.locator("#eco-events");
    await eco.locator("summary").click();
    const activity = eco.locator("form").filter({ has: page.getByLabel("Activity type") });
    await activity.getByLabel("Activity type").selectOption("plogging");
    await activity.locator('input[name="date"]').fill(today);
    await activity.locator('input[name="minutes"]').fill("32");
    await activity.getByRole("button", { name: "Save", exact: true }).click();
    const savedActivity = eco.locator(".functional-list").getByText("Plogging · " + today + " · 32 minutes");
    await savedActivity.waitFor();
    assert.deepEqual((await api("community/eco-activities", 200, { cookie: otherWeb.cookie })).value.activities, []);

    await page.reload();
    await entry.waitFor();
    await nutrition.locator("summary").click();
    await nutrition.locator("input[type=date]").fill(today);
    await nutrition.locator(".functional-list").getByText(meal, { exact: true }).waitFor();
    await eco.locator("summary").click();
    await savedActivity.waitFor();
    const saved = (await api("workouts", 200, { cookie: web.cookie })).value.workouts.find((workout) => workout.title === planName);
    await api("workouts/" + saved.id + "/sets", 404, { cookie: otherWeb.cookie });
    assert.deepEqual((await api("nutrition?day=" + today, 200, { cookie: otherWeb.cookie })).value.entries, []);
    await checkAnatomy(page);
    await checkZeroEquipment(page, origin);
  } finally {
    await browser.close();
  }

  console.log("Athlete WEB flow passed: planning, completion, sets, nutrition, analytics, history, private eco journal, Anatomy and Zero Equipment.");
}
