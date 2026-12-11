import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import worker from "../server/worker.mjs";
import { ZERO_CIRCUITS, ZERO_EXERCISES } from "../public/assets/zero-catalog.js";

const locales = ["uk", "en", "ru", "zh-Hant"];
const categories = ["bodyweight", "bottles", "bench", "wall", "limited", "warmup", "mobility", "cardio", "strength", "recovery"];
const focuses = ["beginner", "intermediate", "advanced", "overweight", "limited", "fullbody", "split", "strength", "morning", "recovery"];
const inventories = ["none", "bottles", "bench", "wall"];

function assertLocalized(value, label) {
  assert.ok(Array.isArray(value), label);
  assert.equal(value.length, 4, label);
  for (const entry of value) assert.ok(typeof entry === "string" && entry.trim().length > 0, label);
}

async function catalog(path) {
  const response = await worker.fetch(new Request(`https://local.invalid${path}`), {}, {});
  assert.equal(response.status, 200, path);
  return response.json();
}

test("zero equipment client catalog has complete localized exercises and circuits", () => {
  assert.ok(ZERO_EXERCISES.length >= 60);
  assert.ok(ZERO_CIRCUITS.length >= 20);
  assert.equal(new Set(ZERO_EXERCISES.map((item) => item.id)).size, ZERO_EXERCISES.length);
  assert.equal(new Set(ZERO_CIRCUITS.map((item) => item.id)).size, ZERO_CIRCUITS.length);
  assert.deepEqual(new Set(ZERO_EXERCISES.map((item) => item.category)), new Set(categories));

  const exerciseIds = new Set(ZERO_EXERCISES.map((item) => item.id));
  for (const exercise of ZERO_EXERCISES) {
    assertLocalized(exercise.name, `${exercise.id}.name`);
    assertLocalized(exercise.technique, `${exercise.id}.technique`);
    assertLocalized(exercise.mistakes, `${exercise.id}.mistakes`);
    assertLocalized(exercise.precautions, `${exercise.id}.precautions`);
    assertLocalized(exercise.variant, `${exercise.id}.variant`);
    assert.ok(exercise.muscles.length > 0, exercise.id);
    assert.ok([1, 2, 3].includes(exercise.difficulty), exercise.id);
    assert.ok(inventories.includes(exercise.inventory), exercise.id);
    assert.ok(["reps", "time"].includes(exercise.dose.kind), exercise.id);
    assert.ok(Number.isInteger(exercise.dose.min) && exercise.dose.min > 0, exercise.id);
    assert.ok(Number.isInteger(exercise.dose.max) && exercise.dose.max >= exercise.dose.min, exercise.id);
  }

  for (const circuit of ZERO_CIRCUITS) {
    assertLocalized(circuit.name, `${circuit.id}.name`);
    assertLocalized(circuit.instructions, `${circuit.id}.instructions`);
    assertLocalized(circuit.softer, `${circuit.id}.softer`);
    assert.ok(focuses.includes(circuit.focus), circuit.id);
    assert.ok([1, 2, 3].includes(circuit.level), circuit.id);
    assert.ok(Number.isInteger(circuit.rounds) && circuit.rounds >= 1, circuit.id);
    assert.ok(circuit.steps.length >= 3, circuit.id);
    for (const step of circuit.steps) {
      assert.ok(exerciseIds.has(step.exerciseId), `${circuit.id}: ${step.exerciseId}`);
      assert.ok(Number.isInteger(step.workSeconds) && step.workSeconds >= 10 && step.workSeconds <= 120);
      assert.ok(Number.isInteger(step.restSeconds) && step.restSeconds >= 0 && step.restSeconds <= 120);
    }
  }
});

test("zero equipment server catalog mirrors the client catalog in every locale", async () => {
  const serverByLocale = new Map();
  for (const locale of locales) {
    const circuitsBody = await catalog(`/api/v1/catalog/zero-equipment?locale=${locale}`);
    assert.equal(circuitsBody.locale, locale);
    assert.equal(circuitsBody.circuits.length, ZERO_CIRCUITS.length);
    assert.deepEqual(circuitsBody.circuits.map((item) => item.id), ZERO_CIRCUITS.map((item) => item.id));
    for (const circuit of circuitsBody.circuits) {
      assert.ok(circuit.name.length > 2, `${locale}:${circuit.id}.name`);
      assert.ok(circuit.instructions.length > 10, `${locale}:${circuit.id}.instructions`);
      assert.ok(circuit.softer.length > 2, `${locale}:${circuit.id}.softer`);
    }

    const exercisesBody = await catalog(`/api/v1/catalog/exercises?locale=${locale}`);
    assert.equal(exercisesBody.locale, locale);
    const serverExercises = new Map(exercisesBody.exercises.map((item) => [item.id, item]));
    serverByLocale.set(locale, serverExercises);
    for (const exercise of ZERO_EXERCISES) {
      const serverExercise = serverExercises.get(exercise.id);
      assert.ok(serverExercise, `${locale}: missing ${exercise.id}`);
      assert.equal(serverExercise.category, exercise.category, `${locale}:${exercise.id}.category`);
      assert.deepEqual(serverExercise.muscles, exercise.muscles, `${locale}:${exercise.id}.muscles`);
      assert.equal(serverExercise.difficulty, exercise.difficulty, `${locale}:${exercise.id}.difficulty`);
      assert.equal(serverExercise.inventory, exercise.inventory, `${locale}:${exercise.id}.inventory`);
      assert.deepEqual(serverExercise.dose, exercise.dose, `${locale}:${exercise.id}.dose`);
      for (const key of ["name", "cue", "technique", "mistakes", "precautions", "variant"]) {
        assert.ok(serverExercise[key]?.trim().length > 0, `${locale}:${exercise.id}.${key}`);
      }
    }
    for (const circuit of circuitsBody.circuits) {
      for (const step of circuit.steps) assert.ok(serverExercises.has(step.exerciseId), `${locale}:${circuit.id}:${step.exerciseId}`);
    }
  }

  for (const category of categories) {
    const body = await catalog(`/api/v1/catalog/exercises?locale=en&category=${category}`);
    assert.ok(body.exercises.length > 0, category);
    assert.ok(body.exercises.every((item) => item.category === category), category);
    for (const exercise of ZERO_EXERCISES.filter((item) => item.category === category)) {
      assert.ok(body.exercises.some((item) => item.id === exercise.id), `${category}:${exercise.id}`);
    }
  }
  assert.ok(serverByLocale);
});

test("served bundle wires the speech-free zero equipment component to the workout journal", () => {
  const bundle = fs.readFileSync(new URL("../public/assets/index-pylL1wjB.js", import.meta.url), "utf8");
  assert.match(bundle, /import \{ ZeroEquipment \} from "\.\/zero-equipment\.js"/);
  assert.match(bundle, /import \{ ModulePage, PlatformCards \} from "\.\/module-pages\.js"/);
  assert.match(bundle, /"\/zero":"zero"/);
  assert.match(bundle, /"\/junior":"junior"/);
  assert.match(bundle, /PlatformCards,\{react:d/);
  assert.match(bundle, /fullModule/);
  assert.doesNotMatch(bundle, /speechSynthesis|SpeechSynthesisUtterance/);

  const component = fs.readFileSync(new URL("../public/assets/zero-equipment.js", import.meta.url), "utf8");
  assert.match(component, /from "\.\/zero-catalog\.js"/);
  assert.doesNotMatch(component, /speechSynthesis|SpeechSynthesisUtterance|voiceRef|Voice guidance/);
  assert.match(component, /sync\/push/);
  assert.match(component, /entity: "workout"/);
  assert.match(component, /workouts\/\$\{value\.id\}\/sets/);
  assert.match(component, /iron-zero-pending/);

  const serviceWorker = fs.readFileSync(new URL("../public/service-worker.js", import.meta.url), "utf8");
  assert.match(serviceWorker, /"\/assets\/zero-equipment\.js"/);
  assert.match(serviceWorker, /"\/assets\/zero-catalog\.js"/);
  assert.match(serviceWorker, /"\/assets\/module-pages\.js"/);

  const modulePages = fs.readFileSync(new URL("../public/assets/module-pages.js", import.meta.url), "utf8");
  assert.match(modulePages, /from "\.\/zero-equipment\.js"/);
  assert.match(modulePages, /accountId:/);
  assert.doesNotMatch(modulePages, /speechSynthesis|SpeechSynthesisUtterance/);
});
