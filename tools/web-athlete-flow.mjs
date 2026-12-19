import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

async function checkZeroEquipment(page, origin, api, web) {
  await page.goto(new URL("/zero", origin.href).href);
  const circuit = page.locator("#zero .zero-details");
  await circuit.locator("summary").click();
  assert.ok(await circuit.locator(".functional-list li").count() > 0);
  const circuitSelect = circuit.locator("select").first();
  const categorySelect = circuit.locator("select").nth(1);
  assert.ok(await circuitSelect.locator("option").count() >= 20);
  assert.ok(await circuit.locator(".functional-list li button").count() >= 60);
  assert.equal(await circuit.getByRole("button", { name: /Voice guidance/i }).count(), 0);

  await categorySelect.selectOption("bottles");
  const bottleExercise = circuit.getByRole("button", { name: "Bottle goblet squat", exact: true });
  await bottleExercise.waitFor();
  assert.equal(await circuit.locator(".functional-list li button").count(), 8);
  await bottleExercise.click();
  const exerciseDetails = await circuit.innerText();
  for (const label of ["Technique:", "Muscles:", "Difficulty:", "Equipment:", "Repetitions or duration:", "Common mistakes:", "Precautions:", "Easier exercise option:"]) {
    assert.ok(exerciseDetails.includes(label), label);
  }
  await categorySelect.selectOption("all");
  assert.ok(await circuit.locator(".functional-list li button").count() >= 60);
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

  await circuitSelect.selectOption("1");
  assert.match(await circuit.locator("summary").innerText(), /Small-space|Мале приміщення|Небольшое|小空間/);
  await circuitSelect.selectOption("0");
  assert.match(await circuit.locator("summary").innerText(), /Beginner|Початківц|Начальн|初學|入門/);

  await page.evaluate(() => {
    window.__zeroSpeechCalls = 0;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() { window.__zeroSpeechCalls += 1; },
        getVoices: () => [],
        speak() { window.__zeroSpeechCalls += 1; },
      },
    });
  });
  await circuit.getByRole("button", { name: "Start timer" }).click();
  await page.clock.runFor(1_250);
  for (let count = 0; count < 3; count += 1) {
    await circuit.getByRole("button", { name: "Add repetition" }).click();
  }
  await circuit.getByText(/Reps · .+: 3/).waitFor();
  await page.clock.runFor(30_000);
  await circuit.getByText(/Rest interval/).waitFor();
  assert.equal(await page.evaluate(() => window.__zeroSpeechCalls), 0);
  await page.clock.runFor(35_000);
  assert.equal(await page.evaluate(() => window.__zeroSpeechCalls), 0);
  await circuit.getByRole("button", { name: "Pause", exact: true }).click();
  await circuit.getByRole("button", { name: "Count a round" }).click();
  await circuit.getByText("Rounds: 1", { exact: true }).waitFor();
  await circuit.getByRole("button", { name: "Finish workout" }).click();
  await circuit.getByText(/Workout saved to the athlete log/).waitFor();
  assert.equal(await page.evaluate(() => window.__zeroSpeechCalls), 0);
  assert.equal(await circuit.getByRole("button", { name: /Voice guidance/i }).count(), 0);

  const { workouts } = (await api("workouts", 200, { cookie: web.cookie })).value;
  const saved = workouts.find((workout) => workout.title.startsWith("ZERO EQUIPMENT"));
  assert.ok(saved, JSON.stringify(workouts.map((workout) => workout.title)));
  assert.match(saved.title, /1 Rounds · 3 Reps/);
  assert.ok(saved.minutes >= 1);
  const { sets } = (await api(`workouts/${saved.id}/sets`, 200, { cookie: web.cookie })).value;
  assert.ok(sets.some((entry) => entry.exercise_id === "squat" && entry.reps === 3), JSON.stringify(sets));

  await page.clock.resume();
  const secondPage = page;
  {
    await secondPage.goto(new URL("/dashboard", origin).href);
    await secondPage.locator(".workout-title strong").getByText(saved.title, { exact: true }).waitFor();

    const pendingTitle = "ZERO EQUIPMENT · Pending check · 1 Rounds · 5 Reps";
    await secondPage.evaluate((value) => localStorage.setItem("iron-zero-pending", JSON.stringify(value)), {
      id: randomUUID(),
      operationId: randomUUID(),
      title: pendingTitle,
      minutes: 2,
      date: new Date().toISOString().slice(0, 10),
      rounds: 1,
      reps: { march: 5 },
    });
    await secondPage.goto(new URL("/zero", origin.href).href);
    const pendingDetails = secondPage.locator("#zero .zero-details");
    await pendingDetails.locator("summary").click();
    await pendingDetails.getByText(/Workout saved to the athlete log/).waitFor({ timeout: 8000 });
    assert.equal(await secondPage.evaluate(() => localStorage.getItem("iron-zero-pending")), null);
    const afterPending = (await api("workouts", 200, { cookie: web.cookie })).value.workouts;
    const pendingWorkout = afterPending.find((workout) => workout.title === pendingTitle);
    assert.ok(pendingWorkout);
    const pendingSets = (await api(`workouts/${pendingWorkout.id}/sets`, 200, { cookie: web.cookie })).value.sets;
    assert.ok(pendingSets.some((entry) => entry.exercise_id === "march" && entry.reps === 5));

    for (const [locale, finishLabel] of [["uk", "Завершити тренування"], ["ru", "Завершить тренировку"], ["zh-Hant", "結束訓練"]]) {
      await secondPage.locator(".select-language select").selectOption(locale);
      const localized = secondPage.locator("#zero .zero-details");
      assert.ok(await localized.locator("select").first().locator("option").count() >= 20);
      assert.ok((await localized.locator("summary").innerText()).length > 0);
      await localized.getByRole("button", { name: finishLabel }).waitFor();
      assert.equal(await secondPage.locator("html").getAttribute("lang"), locale);
    }
    await secondPage.locator(".select-language select").selectOption("en");
    const themeBefore = await secondPage.locator("html").getAttribute("data-theme");
    await secondPage.locator(".theme-button").click();
    assert.notEqual(await secondPage.locator("html").getAttribute("data-theme"), themeBefore);
    assert.ok(await secondPage.locator("#zero").isVisible());

    const guestContext = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    try {
      await guestContext.addInitScript(() => localStorage.setItem("iron-locale", "en"));
      const guestPage = await guestContext.newPage();
      await guestPage.goto(new URL("/zero", origin.href).href);
      const guestCircuit = guestPage.locator("#zero .zero-details");
      await guestCircuit.locator("summary").click();
      await guestCircuit.getByRole("button", { name: "Start timer" }).click();
      await guestCircuit.getByRole("button", { name: "Count a round" }).click();
      await guestCircuit.getByRole("button", { name: "Add repetition" }).click();
      await guestCircuit.getByRole("button", { name: "Finish workout" }).click();
      await guestCircuit.getByText(/Sign in or join to save this result/).waitFor();
      const guestPending = JSON.parse(await guestPage.evaluate(() => localStorage.getItem("iron-zero-pending")));
      assert.match(guestPending.title, /ZERO EQUIPMENT · .* · 1 Rounds · 1 Reps/);
      assert.equal(guestPending.rounds, 1);
    } finally {
      await guestContext.close();
    }
  }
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
    await checkZeroEquipment(page, origin, api, web);
  } finally {
    await browser.close();
  }

  console.log("Athlete WEB flow passed: planning, completion, sets, nutrition, analytics, history, private eco journal, Zero Equipment.");
}
