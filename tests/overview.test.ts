import assert from "node:assert/strict";
import test from "node:test";
import { initialStore } from "../src/domain/seed.ts";
import { getOverview } from "../src/domain/overview.ts";
import { balance } from "../src/domain/reservations.ts";

test("Resumen distingue cobros de hoy de todos los abonos", () => {
  const overview = getOverview(initialStore, "2026-11-05");
  assert.equal(overview.todayCollected, 70);
  assert.equal(overview.collected, 255);
  assert.equal(overview.pending, 178);
});
test("solo los apartados pagados y sin entregar aparecen listos", () => {
  const overview = getOverview(initialStore, "2026-11-08");
  assert.deepEqual(
    overview.ready.map((item) => item.id),
    ["AP-1022"],
  );
  assert.equal(overview.activeCount, 4);
});
test("Resumen prioriza próximas entregas pendientes y los últimos abonos sin alterar el negocio", () => {
  const before = structuredClone(initialStore);
  const overview = getOverview(initialStore, "2026-11-08");
  assert.equal(overview.upcoming[0].id, "AP-1020");
  assert.equal(overview.recentPayments[0].reservationId, "AP-1024");
  assert.equal(
    overview.upcoming.some((item) => item.delivered),
    false,
  );
  assert.deepEqual(initialStore, before);
});

test("Resumen coincide con el cálculo directo en un negocio grande", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const day = (n: number) => `2026-11-${String(1 + (n % 28)).padStart(2, "0")}`;
  const reservations = Array.from({ length: 400 }, (_, index) => {
    const total = Math.round(random() * 20000) / 100 + 1;
    const payments = Array.from(
      { length: Math.floor(random() * 4) },
      (_, p) => ({
        id: `${index}-${p}`,
        amount: Math.round(random() * total * 25) / 100,
        date: day(Math.floor(random() * 28)),
      }),
    );
    return {
      ...initialStore.reservations[0],
      id: `AP-${index}`,
      client: `Cliente ${index % 50}`,
      total,
      payments,
      due: random() > 0.3 ? day(Math.floor(random() * 28)) : "",
      delivered: random() > 0.85,
    };
  });
  const store = { ...initialStore, reservations };
  const overview = getOverview(store, "2026-11-10");
  const owed = (r: (typeof reservations)[number]) =>
    Math.max(
      0,
      Math.round(
        (r.total - r.payments.reduce((s, p) => s + p.amount, 0)) * 100,
      ) / 100,
    );
  const close = (a: number, b: number) =>
    assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);
  close(
    overview.pending,
    reservations.reduce((s, r) => s + owed(r), 0),
  );
  close(
    overview.collected,
    reservations.reduce(
      (s, r) => s + r.payments.reduce((t, p) => t + p.amount, 0),
      0,
    ),
  );
  close(
    overview.todayCollected,
    reservations
      .flatMap((r) => r.payments)
      .filter((p) => p.date === "2026-11-10")
      .reduce((s, p) => s + p.amount, 0),
  );
  assert.equal(
    overview.activeCount,
    reservations.filter((r) => owed(r) > 0).length,
  );
  assert.deepEqual(
    overview.ready.map((r) => r.id),
    reservations.filter((r) => owed(r) === 0 && !r.delivered).map((r) => r.id),
  );
  assert.deepEqual(
    overview.upcoming.map((r) => r.id),
    reservations
      .filter((r) => !r.delivered && r.due)
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 3)
      .map((r) => r.id),
  );
  assert.deepEqual(
    overview.recentPayments.map((p) => p.id),
    reservations
      .flatMap((r) => r.payments)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3)
      .map((p) => p.id),
  );
});

test("Hoy separa cobros vencidos de las próximas entregas con saldo", () => {
  const day = "2026-11-20";
  const overview = getOverview(initialStore, day);
  for (const item of overview.overdue) {
    assert.ok(item.due < day);
    assert.ok(!item.delivered);
  }
  for (const item of overview.nextDeliveries) {
    assert.ok(item.due >= day);
    assert.ok(!item.delivered);
  }
  const overdueIds = new Set(overview.overdue.map((item) => item.id));
  assert.equal(
    overview.nextDeliveries.some((item) => overdueIds.has(item.id)),
    false,
  );
  assert.deepEqual(
    overview.overdue.map((item) => item.id),
    ["AP-1020", "AP-1021", "AP-1023"],
  );
  assert.deepEqual(
    overview.nextDeliveries.map((item) => item.id),
    ["AP-1024"],
  );
  const dues = overview.overdue.map((item) => item.due);
  assert.deepEqual(dues, [...dues].sort());
});

test("Resumen suma solo el saldo de los cobros vencidos", () => {
  const overview = getOverview(initialStore, "2026-11-20");
  const expected = overview.overdue.reduce(
    (sum, item) => sum + balance(item),
    0,
  );
  assert.ok(expected > 0);
  assert.equal(overview.overdueAmount, expected);
  assert.ok(overview.overdueAmount < overview.pending);
  assert.equal(getOverview(initialStore, "2000-01-01").overdueAmount, 0);
});
