import assert from "node:assert/strict";
import test from "node:test";
import { balance, paid, status } from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";

test("un apartado acumula varios abonos y conserva su saldo pendiente", () => {
  const reservation = {
    ...initialStore.reservations[0],
    total: 120,
    payments: [
      { id: "1", amount: 20, date: "2026-11-01" },
      { id: "2", amount: 35, date: "2026-11-02" },
    ],
  };
  assert.equal(paid(reservation), 55);
  assert.equal(balance(reservation), 65);
  assert.equal(status(reservation), "En curso");
});

test("un apartado sin abonos debe el total", () => {
  const reservation = { ...initialStore.reservations[0], payments: [] };
  assert.equal(paid(reservation), 0);
  assert.equal(balance(reservation), reservation.total);
});

test("un pago final completa el apartado y la entrega cambia su estado", () => {
  const reservation = {
    ...initialStore.reservations[0],
    total: 65,
    payments: [{ id: "1", amount: 65, date: "2026-11-01" }],
  };
  assert.equal(balance(reservation), 0);
  assert.equal(status(reservation), "Completado");
  assert.equal(status({ ...reservation, delivered: true }), "Entregado");
});

test("el saldo maneja los centavos sin residuos de coma flotante", () => {
  const reservation = {
    ...initialStore.reservations[0],
    total: 0.3,
    payments: [{ id: "1", amount: 0.1, date: "2026-11-01" }],
  };
  assert.equal(balance(reservation), 0.2);
});
