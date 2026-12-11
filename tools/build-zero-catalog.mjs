import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { ZERO_CIRCUITS, ZERO_EXERCISES } from "../public/assets/zero-catalog.js";

const workerPath = new URL("../server/worker.mjs", import.meta.url);
let source = fs.readFileSync(workerPath, "utf8");

function arrayLiteralEnd(text, openIndex) {
  assert.equal(text[openIndex], "[");
  let depth = 0;
  let quote = null;
  for (let index = openIndex; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === "\\") index += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "[") depth += 1;
    else if (char === "]") {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error("unterminated array literal");
}

function parseLiteral(literal) {
  return vm.runInNewContext(`(${literal})`, Object.create(null));
}

function serializeEntries(entries) {
  return entries.length ? "\n" + entries.map((entry) => "  " + JSON.stringify(entry)).join(",\n") + "\n" : "\n";
}

function replaceArray(declName, generated, startMarker, endMarker) {
  const starts = source.split(startMarker).length - 1;
  const ends = source.split(endMarker).length - 1;
  assert.ok(starts <= 1 && ends <= 1 && starts === ends, `${declName} markers inconsistent`);
  if (starts === 1) {
    const start = source.indexOf(startMarker) + startMarker.length;
    const end = source.indexOf(endMarker);
    const current = parseLiteral("[" + source.slice(start, end) + "]");
    source = source.slice(0, start) + serializeEntries(generated) + source.slice(end);
    return current;
  }
  const decl = source.indexOf(`var ${declName} = [`);
  assert.ok(decl >= 0, `${declName} declaration not found`);
  const open = source.indexOf("[", decl);
  const close = arrayLiteralEnd(source, open);
  const current = parseLiteral(source.slice(open, close + 1));
  source = source.slice(0, open + 1) + " " + startMarker + serializeEntries(generated) + endMarker + " " + source.slice(close);
  return current;
}

function serverExercise(exercise) {
  return {
    id: exercise.id,
    group: exercise.group,
    equipment: "bodyweight",
    name: [...exercise.name],
    cue: [...exercise.technique],
    category: exercise.category,
    muscles: [...exercise.muscles],
    difficulty: exercise.difficulty,
    inventory: exercise.inventory,
    dose: { ...exercise.dose },
    mistakes: [...exercise.mistakes],
    precautions: [...exercise.precautions],
    variant: [...exercise.variant],
  };
}

const existingExercises = replaceArray("exercises", [], "/* zero-catalog:exercises:start */", "/* zero-catalog:exercises:end */");
const merged = new Map();
for (const entry of existingExercises) merged.set(entry.id, entry);
for (const exercise of ZERO_EXERCISES) {
  const previous = merged.get(exercise.id);
  merged.set(exercise.id, { ...(previous ?? {}), ...serverExercise(exercise), equipment: previous?.equipment ?? "bodyweight" });
}
const exercisesOut = [...merged.values()];
replaceArray("exercises", exercisesOut, "/* zero-catalog:exercises:start */", "/* zero-catalog:exercises:end */");

const serverCircuits = ZERO_CIRCUITS.map((circuit) => ({
  id: circuit.id,
  focus: circuit.focus,
  level: circuit.level,
  rounds: circuit.rounds,
  name: [...circuit.name],
  instructions: [...circuit.instructions],
  softer: [...circuit.softer],
  steps: circuit.steps.map((step) => ({ ...step })),
}));
replaceArray("zeroCircuits", serverCircuits, "/* zero-catalog:circuits:start */", "/* zero-catalog:circuits:end */");

const exerciseIds = new Set(exercisesOut.map((entry) => entry.id));
for (const circuit of serverCircuits) {
  for (const step of circuit.steps) assert.ok(exerciseIds.has(step.exerciseId), `${circuit.id}: unknown exercise ${step.exerciseId}`);
}
assert.equal(new Set(ZERO_EXERCISES.map((item) => item.id)).size, ZERO_EXERCISES.length, "duplicate zero exercise ids");
assert.equal(new Set(ZERO_CIRCUITS.map((item) => item.id)).size, ZERO_CIRCUITS.length, "duplicate circuit ids");

fs.writeFileSync(workerPath, source);
console.log(`Zero catalog synced: ${ZERO_EXERCISES.length} exercises (${exercisesOut.length} server entries), ${serverCircuits.length} circuits.`);
