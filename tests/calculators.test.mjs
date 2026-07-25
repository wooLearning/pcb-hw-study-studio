import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateRcCutoff,
  calculateReflection,
  calculateScopeRiseTime,
  formatEngineering,
} from "../scripts/calculators.js";

test("RC cutoff calculator uses resistance and capacitance in SI units", () => {
  assert.ok(Math.abs(calculateRcCutoff(1000, 100e-9) - 1591.549) < 0.01);
  assert.throws(() => calculateRcCutoff(0, 1e-9), /양수/);
});

test("reflection calculator reports coefficient and first-load voltage ratio", () => {
  const result = calculateReflection(100, 50);
  assert.equal(result.coefficient, 1 / 3);
  assert.equal(result.loadVoltageRatio, 4 / 3);
  assert.throws(() => calculateReflection(-1, 50), /양수/);
});

test("scope rise-time calculator uses the 0.35 single-pole approximation", () => {
  assert.ok(Math.abs(calculateScopeRiseTime(350e6) - 1e-9) < 1e-15);
});

test("engineering formatter selects a readable SI prefix", () => {
  assert.equal(formatEngineering(1.591549e3, "Hz"), "1.59 kHz");
  assert.equal(formatEngineering(1e-9, "s"), "1.00 ns");
});
