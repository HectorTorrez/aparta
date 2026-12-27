import assert from "node:assert/strict";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { compressResponse } from "../src/server/compression.ts";
import { readId, readText } from "../src/server/input.ts";
import { seal, unseal } from "../src/server/seal.ts";
import {
  contentSecurityPolicy,
  forwardedFor,
} from "../src/server/securityHeaders.ts";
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

test("los identificadores no pueden cambiar la ruta del API", () => {
  assert.equal(readId({ id: "a/../b" }, "id"), "a%2F..%2Fb");
  for (const id of [".", "..", ""])
    assert.throws(() => readId({ id }, "id"), /Datos inválidos/);
});

test("el API recibe la dirección real aunque el cliente envíe otra", () => {
  assert.equal(forwardedFor("1.1.1.1", "10.0.0.2"), "1.1.1.1, 10.0.0.2");
  assert.equal(forwardedFor(undefined, "10.0.0.2"), "10.0.0.2");
  assert.equal(forwardedFor(undefined, undefined), undefined);
});

test("la política de contenido solo permite scripts propios o con nonce", () => {
  const policy = contentSecurityPolicy("abc");
  assert.match(policy, /script-src 'self' 'nonce-abc';/);
  assert.match(policy, /frame-ancestors 'none'/);
});

const htmlRequest = (encoding: string) =>
  new Request("https://aparta.test/", {
    headers: { "Accept-Encoding": encoding },
  });
const htmlResponse = (body: BodyInit) =>
  new Response(body, { headers: { "Content-Type": "text/html" } });

test("el HTML se comprime y conserva su contenido", async () => {
  const text = "apartado ".repeat(500);
  const response = compressResponse(htmlRequest("br, gzip"), htmlResponse(text));
  assert.equal(response.headers.get("Content-Encoding"), "gzip");
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.length < text.length / 10);
  assert.equal(gunzipSync(bytes).toString(), text);
});

test("la compresión entrega cada parte sin esperar el final", async () => {
  let finish = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("<html>"));
      finish = () => controller.close();
    },
  });
  const response = compressResponse(htmlRequest("gzip"), htmlResponse(stream));
  const reader = response.body!
    .pipeThrough(new DecompressionStream("gzip"))
    .getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), "<html>");
  finish();
  assert.equal((await reader.read()).done, true);
});

test("no se comprime lo que el navegador no acepta ni las imágenes", () => {
  const html = htmlResponse("hola");
  assert.equal(compressResponse(htmlRequest("gzip;q=0"), html), html);
  assert.equal(compressResponse(htmlRequest("br"), html), html);
  const image = new Response("x", { headers: { "Content-Type": "image/png" } });
  assert.equal(compressResponse(htmlRequest("gzip"), image), image);
});
