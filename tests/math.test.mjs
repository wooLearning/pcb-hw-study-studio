import test from "node:test";
import assert from "node:assert/strict";
import { dbFromRatio, ratioFromDb, rcStep, reflectionCoefficient, aliasFrequency, capacitorImpedance } from "../app/labs/math.js";

test("lab math returns known engineering values", () => {
  assert.ok(Math.abs(dbFromRatio(2) - 6.0206) < 0.001);
  assert.ok(Math.abs(ratioFromDb(6.0206) - 2) < 0.001);
  assert.ok(Math.abs(rcStep(1, 1) - 0.63212) < 0.0001);
  assert.equal(reflectionCoefficient(50, 50), 0);
  assert.equal(reflectionCoefficient(Infinity, 50), 1);
  assert.equal(aliasFrequency(70, 100), 30);
  assert.ok(capacitorImpedance({ frequency: 1e6, capacitance: 1e-6, esr: 0, esl: 0 }) > 0);
});
