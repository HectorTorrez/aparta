import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyStore,
  hugeStore,
  singleStore,
  worstCaseStore,
} from "./sampleStores.ts";

const TODAY = "2026-12-04";

test("cada tienda de ejemplo tiene folios y productos únicos", () => {
  for (const store of [
    emptyStore(),
    singleStore(TODAY),
    hugeStore(TODAY),
    worstCaseStore(TODAY),
  ]) {
    const reservationIds = store.reservations.map((item) => item.id);
    const productIds = store.products.map((item) => item.id);
    assert.equal(new Set(reservationIds).size, reservationIds.length);
    assert.equal(new Set(productIds).size, productIds.length);
  }
});

test("las tiendas de ejemplo cubren vacío, uno y mil", () => {
  assert.equal(emptyStore().reservations.length, 0);
  assert.equal(singleStore(TODAY).reservations.length, 1);
  assert.equal(singleStore(TODAY).products.length, 1);
  assert.equal(hugeStore(TODAY).reservations.length, 1000);
});

test("el peor caso incluye un apartado cuyo producto fue eliminado", () => {
  const store = worstCaseStore(TODAY);
  const productIds = new Set(store.products.map((item) => item.id));
  assert.ok(store.reservations.some((item) => !productIds.has(item.productId)));
});

test("el peor caso cubre clientes sin apartados, galería múltiple y precio máximo", () => {
  const store = worstCaseStore(TODAY);
  const phonesWithReservations = new Set(
    store.reservations.map((item) => item.phone).filter(Boolean),
  );
  assert.ok(
    store.clients.some((client) => !phonesWithReservations.has(client.phone)),
  );
  assert.ok(
    store.products.some((product) => (product.images?.length ?? 0) >= 3),
  );
  assert.ok(store.products.some((product) => product.price >= 999999));
});
