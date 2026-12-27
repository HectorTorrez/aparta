import assert from "node:assert/strict";
import test from "node:test";
import { readId, readText } from "../src/server/input.ts";
import { seal, unseal } from "../src/server/seal.ts";
import { createSingleFlight } from "../src/server/singleFlight.ts";

const SECRET = "un-secreto-de-prueba-con-mas-de-32-caracteres";

test("la sesión sellada se abre solo con el mismo secreto", () => {
  const token = seal({ user: "Ana" }, SECRET, 100);
  assert.deepEqual(unseal(token, SECRET, 50), { user: "Ana" });
  assert.equal(unseal(token, `${SECRET}-otro`, 50), undefined);
  assert.doesNotMatch(Buffer.from(token, "base64url").toString("latin1"), /Ana/);
});

test("una sesión vencida, alterada o inválida no se abre", () => {
  const token = seal({ user: "Ana" }, SECRET, 100);
  assert.equal(unseal(token, SECRET, 100), undefined);
  const bytes = Buffer.from(token, "base64url");
  bytes[bytes.length - 1] ^= 1;
  assert.equal(unseal(bytes.toString("base64url"), SECRET, 50), undefined);
  assert.equal(unseal("", SECRET, 50), undefined);
  assert.equal(unseal("basura", SECRET, 50), undefined);
});

test("las renovaciones simultáneas del mismo token comparten una llamada", async () => {
  const once = createSingleFlight<number>(1000);
  let calls = 0;
  const run = async () => ++calls;
  assert.deepEqual(
    await Promise.all([once("a", run), once("a", run), once("b", run)]),
    [1, 1, 2],
  );
  assert.equal(await once("a", run), 1);
});

test("una renovación fallida se puede reintentar", async () => {
  const once = createSingleFlight<string>(1000);
  await assert.rejects(once("a", () => Promise.reject(new Error("caído"))));
  assert.equal(await once("a", async () => "listo"), "listo");
});

test("los datos del navegador se validan antes de usarse en una ruta", () => {
  assert.equal(readText({ name: "Ana" }, "name"), "Ana");
  assert.equal(readId({ id: "../auth" }, "id"), "..%2Fauth");
  for (const input of [null, "x", {}, { id: 3 }, { id: "" }])
    assert.throws(() => readId(input, "id"), /Datos inválidos/);
  assert.throws(() => readText({ id: "x".repeat(5000) }, "id"));
});
