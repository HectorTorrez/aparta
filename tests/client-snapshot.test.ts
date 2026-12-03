import assert from "node:assert/strict";
import test from "node:test";
import { initialStore } from "../src/domain/seed.ts";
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

test("el enlace siempre dirige a la consulta pública, sin rutas del vendedor", () => {
  const snapshot = createSnapshot(initialStore, initialStore.reservations[0]);
  for (const base of [
    "https://aparta.example",
    "https://aparta.example/detail?id=AP-1024#viejo",
  ]) {
    const url = new URL(snapshotUrl(base, snapshot));
    assert.equal(url.pathname, "/apartado");
    assert.equal(url.search, "");
    assert.deepEqual(parseSnapshot(url.hash), snapshot);
  }
  assert.throws(() => snapshotUrl("aparta://detail", snapshot));
});

test("las fotos locales no se incluyen en el enlace del cliente", () => {
  for (const image of [
    "file:///app/product-photos/p1.jpg",
    "data:image/jpeg;base64,example",
    "blob:https://aparta.example/photo",
  ]) {
    const store = structuredClone(initialStore);
    store.products.find(
      (product) => product.id === store.reservations[0].productId,
    )!.image = image;
    const snapshot = createSnapshot(store, store.reservations[0]);
    const url = snapshotUrl("https://aparta.example", snapshot);
    assert.equal(parseSnapshot(new URL(url).hash)?.product.image, "");
    assert.equal(
      store.products.find(
        (product) => product.id === store.reservations[0].productId,
      )!.image,
      image,
    );
    assert.ok(url.length < 5000);
  }
});
