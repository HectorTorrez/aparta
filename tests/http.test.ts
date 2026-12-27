import assert from "node:assert/strict";
import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { fetchJson, type HttpError } from "../src/services/http.ts";

async function withServer(
  listener: RequestListener,
  run: (url: string) => Promise<void>,
) {
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test("los errores del API conservan su mensaje y su estado", () =>
  withServer(
    (_request, response) => {
      response.statusCode = 401;
      response.end(JSON.stringify({ error: "No autorizado." }));
    },
    (url) =>
      assert.rejects(fetchJson(url, {}, "Falló."), (cause: HttpError) => {
        assert.equal(cause.message, "No autorizado.");
        assert.equal(cause.status, 401);
        return true;
      }),
  ));

test("una respuesta de error sin JSON usa el mensaje de respaldo", () =>
  withServer(
    (_request, response) => {
      response.statusCode = 502;
      response.end("<html>");
    },
    (url) => assert.rejects(fetchJson(url, {}, "Falló."), /Falló\./),
  ));

test("un servidor que no responde se abandona sin estado HTTP", () =>
  withServer(
    () => {},
    (url) =>
      assert.rejects(fetchJson(url, {}, "Falló.", 50), (cause: HttpError) => {
        assert.match(cause.message, /No pudimos conectar/);
        assert.equal(cause.status, undefined);
        return true;
      }),
  ));

test("un cuerpo que nunca termina también se abandona", () =>
  withServer(
    (_request, response) => {
      response.write('{"a":');
    },
    (url) =>
      assert.rejects(fetchJson(url, {}, "Falló.", 50), /No pudimos conectar/),
  ));
