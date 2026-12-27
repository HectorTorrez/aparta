import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { addReservation, updateProfile } from "../../src/domain/store.ts";
import type { Store } from "../../src/domain/types.ts";
import { queryKeys } from "../../src/queries/keys.ts";
import { readStore, writeStoreChanges } from "../src/queries/storeCache.ts";

const scope = { userId: "u1" };

const store: Store = {
  name: "Tienda Aurora",
  owner: "Ana",
  clients: [],
  products: [
    {
      id: "p1",
      name: "Bolso",
      category: "Bolsos",
      price: 100,
      image: "",
      stock: 2,
    },
  ],
  reservations: [],
};

function clientWith(data: Store) {
  const client = new QueryClient();
  client.setQueryData(queryKeys.profile.detail(scope), {
    name: data.name,
    owner: data.owner,
  });
  client.setQueryData(queryKeys.clients.list(scope), data.clients);
  client.setQueryData(queryKeys.products.list(scope), data.products);
  client.setQueryData(queryKeys.reservations.list(scope), data.reservations);
  return client;
}

test("la tienda solo se lee cuando todos sus dominios están en caché", () => {
  const client = clientWith(store);
  assert.deepEqual(readStore(client, scope), store);
  assert.equal(readStore(client, { userId: "u2" }), undefined);
  client.removeQueries({ queryKey: queryKeys.clients.all(scope) });
  assert.equal(readStore(client, scope), undefined);
  client.clear();
});

test("un apartado optimista cambia sus dominios y se puede revertir", () => {
  const client = clientWith(store);
  const next = addReservation(store, {
    id: "AP-1",
    client: "Rosa Díaz",
    phone: "50370003333",
    productId: "p1",
    total: 100,
    date: "2026-04-01",
    due: "",
    payments: [],
  });
  writeStoreChanges(client, scope, store, next);
  assert.deepEqual(readStore(client, scope), next);
  writeStoreChanges(client, scope, next, store);
  assert.deepEqual(readStore(client, scope), store);
  client.clear();
});

test("un cambio de perfil no toca los otros dominios", () => {
  const client = clientWith(store);
  const products = queryKeys.products.list(scope);
  const before = client.getQueryState(products)?.dataUpdateCount;
  writeStoreChanges(
    client,
    scope,
    store,
    updateProfile(store, { name: "Tienda Luna", owner: "Ana" }),
  );
  assert.equal(readStore(client, scope)?.name, "Tienda Luna");
  assert.equal(client.getQueryState(products)?.dataUpdateCount, before);
  client.clear();
});
