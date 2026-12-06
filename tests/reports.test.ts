import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyStore,
  hugeStore,
  singleStore,
  worstCaseStore,
} from "../src/domain/fixtures.ts";
import {
  buildReport,
  buildReportSummary,
  REPORT_PERIODS,
} from "../src/domain/reports.ts";
import { initialStore } from "../src/domain/seed.ts";
import type { Store } from "../src/domain/types.ts";

const sampleStore: Store = {
  name: "Boutique Sol",
  owner: "Valeria",
  clients: [
    {
      id: "c1",
      name: "María Fernández",
      phone: "50370001111",
      createdAt: "2026-10-01",
    },
    {
      id: "c2",
      name: "Carlos López",
      phone: "50370002222",
      createdAt: "2026-10-05",
    },
    {
      id: "c3",
      name: "Sin Compras",
      phone: "50370009999",
      createdAt: "2026-11-01",
    },
  ],
  products: [
    {
      id: "p1",
      name: "Tenis blancos",
      category: "Tenis",
      price: 100,
      stock: 5,
      image: "",
    },
    {
      id: "p2",
      name: "Bolso café",
      category: "Accesorios",
      price: 50,
      stock: 0,
      image: "",
    },
    {
      id: "p3",
      name: "Lámpara",
      category: "  ",
      price: 40,
      stock: 2,
      image: "",
    },
  ],
  reservations: [
    {
      id: "AP-1",
      client: "María Fernández",
      phone: "50370001111",
      productId: "p1",
      total: 100,
      payments: [
        { id: "pay-1", amount: 40, date: "2026-11-28" },
        { id: "pay-2", amount: 60, date: "2026-12-04" },
      ],
      date: "2026-11-28",
      due: "2026-12-10",
      delivered: true,
      deliveredAt: "2026-12-05",
    },
    {
      id: "AP-2",
      client: "Carlos López",
      phone: "50370002222",
      productId: "p2",
      total: 50,
      payments: [{ id: "pay-3", amount: 20, date: "2026-12-02" }],
      date: "2026-12-02",
      due: "2026-12-03",
    },
    {
      id: "AP-3",
      client: "Ana Ruiz",
      phone: "50370003333",
      productId: "p3",
      total: 40,
      payments: [{ id: "pay-4", amount: 40, date: "2026-11-20" }],
      date: "2026-11-20",
      due: "2026-12-01",
    },
    {
      id: "AP-4",
      client: "Carlos López",
      phone: "50370002222",
      productId: "deleted-prod",
      total: 80,
      payments: [{ id: "pay-5", amount: 10, date: "2026-12-05" }],
      date: "2026-12-05",
      due: "2026-12-20",
    },
  ],
};

test("buildReport calcula cobros, delta y buckets para 7 días", () => {
  const report = buildReport(sampleStore, "2026-12-05", "7d");

  assert.equal(report.hasAnyData, true);
  assert.equal(report.hasPeriodActivity, true);
  assert.equal(report.periodSummary.collected, 90);
  assert.equal(report.periodSummary.previousCollected, 40);
  assert.equal(report.periodSummary.collectedDeltaPercent, 125);
  assert.equal(report.periodSummary.paymentCount, 3);
  assert.equal(report.periodSummary.averagePayment, 30);
  assert.equal(report.periodSummary.soldTotal, 130);
  assert.equal(report.periodSummary.reservationsCreated, 2);
  assert.equal(report.periodSummary.averageTicket, 65);
  assert.equal(report.periodSummary.deliveredCount, 1);

  assert.equal(report.series.length, 7);
  assert.equal(report.series[0].start, "2026-11-29");
  assert.equal(report.series[6].end, "2026-12-05");
  assert.equal(report.peakBucket?.key, "2026-12-04");
  assert.equal(report.peakBucket?.collected, 60);
  assert.equal(report.peakBucket?.ratio, 1);
  assert.equal(
    report.series.reduce((sum, bucket) => sum + bucket.collected, 0),
    90,
  );
});

test("buildReport mantiene la salud de cartera independiente del periodo", () => {
  const week = buildReport(sampleStore, "2026-12-05", "7d");
  const all = buildReport(sampleStore, "2026-12-05", "all");

  assert.deepEqual(week.portfolio, all.portfolio);
  assert.equal(all.portfolio.totalReserved, 270);
  assert.equal(all.portfolio.totalCollected, 170);
  assert.equal(all.portfolio.totalPending, 100);
  assert.equal(all.portfolio.activeCount, 2);
  assert.equal(all.portfolio.onTrackCount, 1);
  assert.equal(all.portfolio.onTrackPending, 70);
  assert.equal(all.portfolio.overdueCount, 1);
  assert.equal(all.portfolio.overduePending, 30);
  assert.equal(all.portfolio.readyCount, 1);
  assert.equal(all.portfolio.readyTotal, 40);
  assert.equal(all.portfolio.deliveredCount, 1);
  assert.equal(all.portfolio.deliveredTotal, 100);
  assert.equal(all.portfolio.completionRate, 0.5);
  assert.equal(all.periodSummary.previousCollected, null);
  assert.equal(all.periodSummary.collectedDeltaPercent, null);
});

test("buildReport agrupa productos, categorías faltantes, clientes e inventario", () => {
  const report = buildReport(sampleStore, "2026-12-05", "all");

  assert.equal(report.topProducts[0].productId, "p1");
  assert.equal(report.topProducts[0].barRatio, 1);
  const deleted = report.topProducts.find(
    (item) => item.productId === "deleted-prod",
  );
  assert.ok(deleted);
  assert.equal(deleted.name, "Producto no disponible");
  assert.equal(deleted.category, "Sin categoría");
  assert.equal(deleted.exists, false);

  const uncategorized = report.categories.find(
    (item) => item.category === "Sin categoría",
  );
  assert.ok(uncategorized);
  assert.equal(uncategorized.reservationsCount, 2);
  assert.equal(uncategorized.totalSold, 120);

  assert.equal(report.topClients[0].name, "María Fernández");
  assert.equal(report.topClients[0].paid, 100);
  assert.equal(report.topDebtors.length, 1);
  assert.equal(report.topDebtors[0].name, "Carlos López");
  assert.equal(report.topDebtors[0].pending, 100);
  assert.equal(report.topDebtors[0].overdueCount, 1);

  assert.equal(report.inventory.productCount, 3);
  assert.equal(report.inventory.totalUnits, 7);
  assert.equal(report.inventory.estimatedValue, 580);
  assert.equal(report.inventory.outOfStockCount, 1);
  assert.equal(report.inventory.lowStockCount, 1);
  assert.equal(report.inventory.activeClientCount, 1);
  assert.equal(report.inventory.totalClientCount, 4);
});

test("buildReport genera 6 buckets para 30d, 90d y all", () => {
  for (const period of ["30d", "90d", "all"] as const) {
    const report = buildReport(sampleStore, "2026-12-05", period);
    assert.equal(report.series.length, 6);
  }
  const month = buildReport(sampleStore, "2026-12-05", "30d");
  assert.equal(month.series[0].start, "2026-11-06");
  assert.equal(month.series[5].end, "2026-12-05");
  assert.equal(
    month.series.reduce((sum, bucket) => sum + bucket.collected, 0),
    170,
  );
});

test("buildReport maneja todos los escenarios extremos sin errores ni NaN", () => {
  const day = "2026-12-05";
  const stores = [
    emptyStore(),
    singleStore(day),
    initialStore,
    worstCaseStore(day),
    hugeStore(day, 300, 40),
  ];

  for (const store of stores) {
    const snapshot = JSON.stringify(store);
    for (const period of REPORT_PERIODS) {
      const report = buildReport(store, day, period);
      assert.equal(Number.isFinite(report.periodSummary.collected), true);
      assert.equal(Number.isFinite(report.periodSummary.averageTicket), true);
      assert.equal(Number.isFinite(report.portfolio.collectionRate), true);
      assert.ok(
        report.portfolio.collectionRate >= 0 &&
          report.portfolio.collectionRate <= 1,
      );
      for (const bucket of report.series) {
        assert.equal(Number.isFinite(bucket.collected), true);
        assert.ok(bucket.ratio >= 0 && bucket.ratio <= 1);
      }
    }
    assert.equal(JSON.stringify(store), snapshot);
  }

  const empty = buildReport(emptyStore(), day, "30d");
  assert.equal(empty.hasAnyData, false);
  assert.equal(empty.peakBucket, null);
  assert.equal(empty.topProducts.length, 0);
  assert.equal(empty.topClients.length, 0);
});

test("buildReportSummary formatea el resumen compartible con datos clave", () => {
  const report = buildReport(sampleStore, "2026-12-05", "30d");
  const text = buildReportSummary("Boutique Sol", report, "2026-12-05");

  assert.match(text, /Reporte de Boutique Sol \(Últimos 30 días\)/);
  assert.match(text, /Cobrado: \$170\.00 \(5 abonos\)/);
  assert.match(text, /Por cobrar: \$100\.00 \(2 activos\)/);
  assert.match(text, /Vencidos: 1 \(\$30\.00\)/);
  assert.match(text, /Producto líder: Tenis blancos/);

  const fallback = buildReportSummary(
    "",
    buildReport(emptyStore(), "2026-12-05", "all"),
    "2026-12-05",
  );
  assert.match(fallback, /Reporte de Mi negocio \(Histórico\)/);
});
