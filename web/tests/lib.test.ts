import assert from "node:assert/strict";
import test from "node:test";
import { fitWithin } from "../src/lib/photo.ts";
import { safeReturnPath } from "../src/lib/returnPath.ts";

test("solo se regresa a rutas propias después de entrar", () => {
  assert.equal(safeReturnPath("/apartados?q=ana#x"), "/apartados?q=ana#x");
  for (const value of [
    "https://malo.com",
    "//malo.com",
    "/\\malo.com",
    "/\t/malo.com",
    "javascript:alert(1)",
    undefined,
  ])
    assert.equal(safeReturnPath(value), undefined);
});

test("las fotos se reducen sin deformarse ni ampliarse", () => {
  assert.deepEqual(fitWithin(1920, 1080, 960), { width: 960, height: 540 });
  assert.deepEqual(fitWithin(300, 200, 960), { width: 300, height: 200 });
});
