import assert from "node:assert/strict";
import test from "node:test";
import { initialStore } from "../src/data.ts";
import { getOverview } from "../src/domain/overview.ts";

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
