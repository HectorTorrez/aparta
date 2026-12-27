import assert from "node:assert/strict";
import test from "node:test";
import { tweenAt } from "../src/lib/motion.ts";

test("el conteo empieza y termina en los montos exactos", () => {
  assert.equal(tweenAt(20, 12.35, 0), 20);
  assert.equal(tweenAt(20, 12.35, 1), 12.35);
  assert.equal(tweenAt(20, 12.35, 1.4), 12.35);
  assert.equal(tweenAt(20, 12.35, -0.1), 20);
});

test("el conteo avanza sin pasarse y en centavos", () => {
  const steps = [0.1, 0.3, 0.5, 0.9].map((at) => tweenAt(0, 312.5, at));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  for (const value of steps) {
    assert.ok(value > 0 && value <= 312.5);
    assert.equal(value, Math.round(value * 100) / 100);
  }
});
