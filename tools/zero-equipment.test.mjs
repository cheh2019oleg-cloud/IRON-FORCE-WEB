import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import worker from "../server/worker.mjs";

const exerciseIds = new Set(["squat", "wall-pushup", "march", "calf-raise", "bridge", "bird-dog", "dead-bug", "bandless-row", "hip-hinge"]);

test("zero equipment catalog returns four localized circuits with catalog exercises", async () => {
  for (const locale of ["uk", "en", "ru", "zh-Hant"]) {
    const response = await worker.fetch(new Request(`https://local.invalid/api/v1/catalog/zero-equipment?locale=${locale}`), {}, {});
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.locale, locale);
    assert.equal(body.circuits.length, 4);
    for (const circuit of body.circuits) {
      assert.ok(circuit.name.length > 2, circuit.id);
      assert.ok(circuit.instructions.length > 10, circuit.id);
      assert.ok(circuit.steps.length >= 3, circuit.id);
      for (const step of circuit.steps) {
        assert.ok(exerciseIds.has(step.exerciseId), step.exerciseId);
        assert.ok(Number.isInteger(step.workSeconds) && step.workSeconds >= 10 && step.workSeconds <= 120);
        assert.ok(Number.isInteger(step.restSeconds) && step.restSeconds >= 0 && step.restSeconds <= 120);
      }
    }
  }
});

test("served bundle wires the extracted zero equipment component to the workout journal", () => {
  const bundle = fs.readFileSync(new URL("../public/assets/index-pylL1wjB.js", import.meta.url), "utf8");
  assert.match(bundle, /import \{ ZeroEquipment \} from "\.\/zero-equipment\.js"/);
  assert.match(bundle, /accountId:i\?\.id\?\?null/);
  const component = fs.readFileSync(new URL("../public/assets/zero-equipment.js", import.meta.url), "utf8");
  assert.match(component, /speechSynthesis/);
  assert.match(component, /SpeechSynthesisUtterance/);
  assert.match(component, /sync\/push/);
  assert.match(component, /entity: "workout"/);
  assert.match(component, /workouts\/\$\{value\.id\}\/sets/);
  assert.match(component, /iron-zero-pending/);
  const workerFile = fs.readFileSync(new URL("../public/service-worker.js", import.meta.url), "utf8");
  assert.match(workerFile, /"\/assets\/zero-equipment\.js"/);
});
