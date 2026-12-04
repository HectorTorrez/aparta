import assert from "node:assert/strict";
import test from "node:test";
import { paymentTimeline, settledOn } from "../src/domain/reservations.ts";
import type { Reservation } from "../src/domain/types.ts";

const base: Reservation = {
  id: "AP-1",
  client: "Ana",
  phone: "",
  productId: "p1",
  total: 100,
  date: "2026-11-01",
  due: "2026-11-20",
  payments: [],
};

test("el historial empieza con la creación del apartado", () => {
  assert.deepEqual(paymentTimeline(base), [
    { kind: "created", id: "created-AP-1", date: "2026-11-01", total: 100 },
  ]);
  assert.equal(settledOn(base), undefined);
});

test("cada abono muestra el saldo restante y marca cuándo se liquidó", () => {
  const reservation: Reservation = {
    ...base,
    payments: [
      { id: "a", amount: 30, date: "2026-11-01" },
      { id: "b", amount: 45.5, date: "2026-11-05" },
      { id: "c", amount: 24.5, date: "2026-11-09" },
    ],
  };
  const payments = paymentTimeline(reservation).filter(
    (event) => event.kind === "payment",
  );
  assert.deepEqual(
    payments.map((event) => [event.balanceAfter, event.first, event.settled]),
    [
      [70, true, false],
      [24.5, false, false],
      [0, false, true],
    ],
  );
  assert.equal(settledOn(reservation), "2026-11-09");
});

test("la entrega aparece al final con su fecha", () => {
  const reservation: Reservation = {
    ...base,
    payments: [{ id: "a", amount: 100, date: "2026-11-02" }],
    delivered: true,
    deliveredAt: "2026-11-04",
  };
  const events = paymentTimeline(reservation);
  assert.deepEqual(events.at(-1), {
    kind: "delivered",
    id: "delivered-AP-1",
    date: "2026-11-04",
  });
  assert.equal(settledOn(reservation), "2026-11-02");
});

test("una entrega antigua sin fecha se conserva en el historial", () => {
  const events = paymentTimeline({ ...base, delivered: true });
  assert.deepEqual(events.at(-1), {
    kind: "delivered",
    id: "delivered-AP-1",
    date: undefined,
  });
});
