import assert from "node:assert/strict";
import test from "node:test";
import {
  FIXTURES,
  fixtureStore,
  isFixtureName,
} from "../src/domain/fixtures.ts";

const TODAY = "2026-12-04";

test("el modo real no reemplaza los datos de la cuenta", () => {
  assert.equal(fixtureStore("real", TODAY), null);
});

test("cada fixture tiene folios y productos únicos", () => {
  for (const name of FIXTURES) {
    const store = fixtureStore(name, TODAY);
    if (!store) continue;
    const reservationIds = store.reservations.map((item) => item.id);
    const productIds = store.products.map((item) => item.id);
    assert.equal(new Set(reservationIds).size, reservationIds.length, name);
    assert.equal(new Set(productIds).size, productIds.length, name);
  }
});

test("los fixtures de tamaño cubren vacío, uno y mil", () => {
  assert.equal(fixtureStore("empty", TODAY)?.reservations.length, 0);
  assert.equal(fixtureStore("one", TODAY)?.reservations.length, 1);
  assert.equal(fixtureStore("one", TODAY)?.products.length, 1);
  assert.equal(fixtureStore("huge", TODAY)?.reservations.length, 1000);
});

test("el peor caso incluye un apartado cuyo producto fue eliminado", () => {
  const store = fixtureStore("worst", TODAY);
  assert.ok(store);
  const productIds = new Set(store.products.map((item) => item.id));
  assert.ok(store.reservations.some((item) => !productIds.has(item.productId)));
});

test("el peor caso cubre clientes sin apartados, galería múltiple y precio máximo", () => {
  const store = fixtureStore("worst", TODAY);
  assert.ok(store);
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

test("solo se aceptan nombres de fixture conocidos", () => {
  assert.equal(isFixtureName("worst"), true);
  assert.equal(isFixtureName("worse"), false);
  assert.equal(isFixtureName(undefined), false);
});
