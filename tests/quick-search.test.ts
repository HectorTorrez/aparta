import assert from "node:assert/strict";
import test from "node:test";
import { clientProfiles } from "../src/domain/clients.ts";
import { indexProducts } from "../src/domain/products.ts";
import { quickSearch, reservationsToCollect } from "../src/domain/quickSearch.ts";
import { countByFilter } from "../src/domain/reservations.ts";
import type { Product, Reservation } from "../src/domain/types.ts";

const DAY = "2026-11-05";

const products: Product[] = [
  { id: "p1", name: "Bolso de cuero", category: "Bolsos", price: 100, stock: 3, image: "" },
];

const reservation = (
  id: string,
  client: string,
  due: string,
  amount: number,
  delivered = false,
): Reservation => ({
  id,
  client,
  phone: "",
  productId: "p1",
  total: 100,
  date: "2026-10-01",
  due,
  delivered,
  payments: [{ id: `${id}-1`, amount, date: "2026-10-01" }],
});

const reservations = [
  reservation("AP-1", "Ángela Ruiz", "", 10),
  reservation("AP-2", "Bruno Díaz", "2026-11-20", 10),
  reservation("AP-3", "Carla Sosa", "2026-11-01", 10),
  reservation("AP-4", "Ángela Ruiz", "2026-11-02", 100),
  reservation("AP-0", "Ángela Ruiz", "2026-10-02", 100, true),
];

const source = {
  reservations,
  products,
  productIndex: indexProducts(products),
  clients: clientProfiles(reservations, DAY),
};

const ids = (items: readonly Reservation[]) => items.map((item) => item.id);

test("la búsqueda global ignora acentos y deja lo entregado al final", () => {
  const results = quickSearch(source, "angela");
  assert.deepEqual(ids(results.reservations), ["AP-1", "AP-4", "AP-0"]);
  assert.deepEqual(
    results.clients.map((client) => client.name),
    ["Ángela Ruiz"],
  );
  assert.deepEqual(results.products, []);
});

test("la búsqueda global encuentra productos y limita cada grupo", () => {
  const results = quickSearch(source, "bolso", 2);
  assert.equal(results.products.length, 1);
  assert.equal(results.reservations.length, 2);
});

test("sin texto la búsqueda global no devuelve resultados", () => {
  assert.deepEqual(quickSearch(source, "  "), {
    reservations: [],
    clients: [],
    products: [],
  });
});

test("para abonar solo aparecen apartados con saldo, primero los vencidos", () => {
  const pending = reservationsToCollect(
    reservations,
    source.productIndex,
    "",
    DAY,
  );
  assert.deepEqual(ids(pending), ["AP-3", "AP-2", "AP-1"]);
});

test("cada estado cuenta sus apartados", () => {
  assert.deepEqual(countByFilter(reservations), {
    Todos: 5,
    "En curso": 3,
    Pagados: 1,
    Entregados: 1,
  });
});
