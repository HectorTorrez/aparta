import assert from "node:assert/strict";
import test from "node:test";
import { indexProducts } from "../src/domain/products.ts";
import {
  createPayment,
  filterReservations,
  isReadyForDelivery,
  matchesFilter,
  progress,
  totalBalance,
} from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";

const products = indexProducts(initialStore.products);
const ids = (items: { id: string }[]) => items.map((item) => item.id);

test("cada filtro muestra solo los apartados de su estado", () => {
  const { reservations } = initialStore;
  assert.equal(
    filterReservations(reservations, products, "Todos", "").length,
    6,
  );
  assert.deepEqual(
    ids(filterReservations(reservations, products, "En curso", "")),
    ["AP-1024", "AP-1023", "AP-1021", "AP-1020"],
  );
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Pagados", "")),
    ["AP-1022"],
  );
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Entregados", "")),
    ["AP-1019"],
  );
});

test("la búsqueda ignora mayúsculas, acentos y espacios", () => {
  const { reservations } = initialStore;
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Todos", "  maria ")),
    ["AP-1024"],
  );
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Todos", "SOFÍA")),
    ["AP-1020"],
  );
});

test("la búsqueda encuentra apartados por producto y por número", () => {
  const { reservations } = initialStore;
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Todos", "samba")),
    ["AP-1021"],
  );
  assert.deepEqual(
    ids(filterReservations(reservations, products, "Todos", "ap-1022")),
    ["AP-1022"],
  );
  assert.deepEqual(
    filterReservations(reservations, products, "Entregados", "samba"),
    [],
  );
});

test("un producto eliminado no rompe la búsqueda", () => {
  const orphan = { ...initialStore.reservations[0], productId: "borrado" };
  assert.deepEqual(
    ids(filterReservations([orphan], products, "Todos", "maría")),
    ["AP-1024"],
  );
  assert.deepEqual(filterReservations([orphan], products, "Todos", "nike"), []);
});

test("un apartado entregado no cuenta como listo para entregar", () => {
  const paidUp = initialStore.reservations.find(
    (item) => item.id === "AP-1022",
  )!;
  assert.equal(isReadyForDelivery(paidUp), true);
  assert.equal(isReadyForDelivery({ ...paidUp, delivered: true }), false);
  assert.equal(matchesFilter({ ...paidUp, delivered: true }, "Pagados"), false);
});

test("el progreso del pago queda entre 0 y 1", () => {
  const base = initialStore.reservations[0];
  assert.equal(progress({ ...base, payments: [] }), 0);
  assert.equal(progress(base), 0.5);
  assert.equal(progress({ ...base, total: 0 }), 1);
  assert.equal(
    progress({
      ...base,
      payments: [{ id: "x", amount: 500, date: "2026-11-01" }],
    }),
    1,
  );
});

test("un abono nuevo se redondea a centavos", () => {
  assert.deepEqual(createPayment(10.005, "2026-11-08", 42), {
    id: "42",
    amount: 10.01,
    date: "2026-11-08",
  });
});

test("el saldo total suma solo lo que falta por pagar", () => {
  const reservations = [
    { ...initialStore.reservations[0], total: 100, payments: [] },
    {
      ...initialStore.reservations[0],
      id: "AP-X",
      total: 50,
      payments: [createPayment(80, "2026-11-01", 1)],
    },
  ];
  assert.equal(totalBalance(reservations), 100);
  assert.equal(totalBalance([]), 0);
});
