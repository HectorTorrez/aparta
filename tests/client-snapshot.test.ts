import assert from "node:assert/strict";
import test from "node:test";
import { initialStore } from "../src/data.ts";
import {
  createSnapshot,
  parseSnapshot,
  snapshotUrl,
} from "../src/domain/clientSnapshot.ts";

test("un enlace conserva nombres, producto e historial de abonos", () => {
  const snapshot = createSnapshot(initialStore, initialStore.reservations[0]);
  const url = snapshotUrl("https://aparta.example/#viejo", snapshot);
  assert.equal(
    parseSnapshot(new URL(url).hash)?.reservation.client,
    "María Fernández",
  );
  assert.deepEqual(parseSnapshot(new URL(url).hash), snapshot);
});

test("la consulta rechaza enlaces incompletos o montos inválidos", () => {
  assert.equal(parseSnapshot("#apartado=%bad"), null);
  assert.equal(parseSnapshot("#otro"), null);
  assert.equal(parseSnapshot("#apartado=" + encodeURIComponent("{}")), null);
  const snapshot = createSnapshot(initialStore, initialStore.reservations[0]);
  snapshot.reservation = { ...snapshot.reservation, total: -1 };
  assert.equal(
    parseSnapshot(
      new URL(snapshotUrl("https://aparta.example/", snapshot)).hash,
    ),
    null,
  );
});

test("una copia compartida mantiene el saldo al generarse", () => {
  const store = structuredClone(initialStore);
  const snapshot = createSnapshot(store, store.reservations[0]);
  const url = snapshotUrl("https://aparta.example/", snapshot);
  store.reservations[0].payments.push({
    id: "nuevo",
    amount: 20,
    date: "2026-11-09",
  });
  const parsed = parseSnapshot(new URL(url).hash);
  assert.equal(parsed?.reservation.payments.length, 1);
  assert.equal(store.reservations[0].payments.length, 2);
});
