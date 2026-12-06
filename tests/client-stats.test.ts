import assert from "node:assert/strict";
import test from "node:test";
import { buildClientStats } from "../src/domain/clientStats.ts";
import type { Product, ProductIndex, Reservation } from "../src/domain/types.ts";

const products: ProductIndex = new Map<string, Product>([
  [
    "p1",
    {
      id: "p1",
      name: "Vestido lino",
      category: "Vestidos",
      price: 120,
      stock: 4,
      image: "",
    },
  ],
  [
    "p2",
    {
      id: "p2",
      name: "Bolso cuero",
      category: "Accesorios",
      price: 80,
      stock: 2,
      image: "",
    },
  ],
  [
    "p3",
    {
      id: "p3",
      name: "Sin categoría",
      category: "   ",
      price: 50,
      stock: 1,
      image: "",
    },
  ],
]);

test("returns empty defaults when the client has no reservations", () => {
  const stats = buildClientStats([], products, "2026-12-05");
  assert.deepEqual(stats, {
    hasReservations: false,
    reservationsCount: 0,
    totalReserved: 0,
    totalPaid: 0,
    totalPending: 0,
    paymentRate: 0,
    paymentCount: 0,
    averageTicket: 0,
    averagePayment: 0,
    onTrackCount: 0,
    overdueCount: 0,
    readyCount: 0,
    deliveredCount: 0,
    lastPayment: null,
    favoriteCategory: null,
    payments: [],
  });
});

test("computes totals, status breakdown, payment averages, last payment, and favorite category", () => {
  const reservations: Reservation[] = [
    {
      id: "r1",
      client: "Ana Ruiz",
      phone: "50370001111",
      productId: "p1",
      date: "2026-11-01",
      due: "2026-12-20",
      total: 120,
      payments: [
        { id: "pay1", date: "2026-11-01", amount: 40 },
        { id: "pay2", date: "2026-12-03", amount: 30 },
      ],
    },
    {
      id: "r2",
      client: "Ana Ruiz",
      phone: "50370001111",
      productId: "p2",
      date: "2026-10-15",
      due: "2026-11-15",
      total: 80,
      payments: [{ id: "pay3", date: "2026-10-15", amount: 20 }],
    },
    {
      id: "r3",
      client: "Ana Ruiz",
      phone: "50370001111",
      productId: "p1",
      date: "2026-10-01",
      due: "2026-10-20",
      total: 100,
      payments: [{ id: "pay4", date: "2026-10-10", amount: 100 }],
    },
    {
      id: "r4",
      client: "Ana Ruiz",
      phone: "50370001111",
      productId: "p3",
      date: "2026-09-01",
      due: "2026-09-20",
      total: 50,
      delivered: true,
      deliveredAt: "2026-09-18",
      payments: [{ id: "pay5", date: "2026-09-10", amount: 50 }],
    },
  ];

  const stats = buildClientStats(reservations, products, "2026-12-05");
  assert.equal(stats.hasReservations, true);
  assert.equal(stats.reservationsCount, 4);
  assert.equal(stats.totalReserved, 350);
  assert.equal(stats.totalPaid, 240);
  assert.equal(stats.totalPending, 110);
  assert.equal(Math.round(stats.paymentRate * 100), 69);
  assert.equal(stats.paymentCount, 5);
  assert.equal(stats.averageTicket, 87.5);
  assert.equal(stats.averagePayment, 48);
  assert.equal(stats.onTrackCount, 1);
  assert.equal(stats.overdueCount, 1);
  assert.equal(stats.readyCount, 1);
  assert.equal(stats.deliveredCount, 1);
  assert.deepEqual(stats.lastPayment, { date: "2026-12-03", amount: 30 });
  assert.equal(stats.favoriteCategory, "Vestidos");
  assert.deepEqual(
    stats.payments.map((entry) => ({
      reservationId: entry.reservationId,
      productName: entry.productName,
      date: entry.date,
      amount: entry.amount,
    })),
    [
      {
        reservationId: "r1",
        productName: "Vestido lino",
        date: "2026-12-03",
        amount: 30,
      },
      {
        reservationId: "r1",
        productName: "Vestido lino",
        date: "2026-11-01",
        amount: 40,
      },
      {
        reservationId: "r2",
        productName: "Bolso cuero",
        date: "2026-10-15",
        amount: 20,
      },
      {
        reservationId: "r3",
        productName: "Vestido lino",
        date: "2026-10-10",
        amount: 100,
      },
      {
        reservationId: "r4",
        productName: "Sin categoría",
        date: "2026-09-10",
        amount: 50,
      },
    ],
  );
});

test("handles reservations without payments or valid product categories", () => {
  const reservations: Reservation[] = [
    {
      id: "r1",
      client: "Luis Pérez",
      phone: "50371112222",
      productId: "missing",
      date: "2026-12-01",
      due: "",
      total: 75,
      payments: [],
    },
    {
      id: "r2",
      client: "Luis Pérez",
      phone: "50371112222",
      productId: "p3",
      date: "2026-12-02",
      due: "2026-12-15",
      total: 50,
      payments: [],
    },
  ];

  const stats = buildClientStats(reservations, products, "2026-12-05");
  assert.equal(stats.totalReserved, 125);
  assert.equal(stats.totalPaid, 0);
  assert.equal(stats.totalPending, 125);
  assert.equal(stats.paymentRate, 0);
  assert.equal(stats.paymentCount, 0);
  assert.equal(stats.averagePayment, 0);
  assert.equal(stats.averageTicket, 62.5);
  assert.equal(stats.onTrackCount, 2);
  assert.equal(stats.lastPayment, null);
  assert.equal(stats.favoriteCategory, null);
});

test("breaks favorite category ties by total amount reserved", () => {
  const reservations: Reservation[] = [
    {
      id: "r1",
      client: "Sofía Mora",
      phone: "50372223333",
      productId: "p2",
      date: "2026-12-01",
      due: "2026-12-20",
      total: 80,
      payments: [],
    },
    {
      id: "r2",
      client: "Sofía Mora",
      phone: "50372223333",
      productId: "p1",
      date: "2026-12-02",
      due: "2026-12-20",
      total: 120,
      payments: [],
    },
  ];

  const stats = buildClientStats(reservations, products, "2026-12-05");
  assert.equal(stats.favoriteCategory, "Vestidos");
});

test("sorts same-day payments with the latest entry first and falls back for missing products", () => {
  const reservations: Reservation[] = [
    {
      id: "r1",
      client: "Mateo Silva",
      phone: "50373334444",
      productId: "missing",
      date: "2026-12-01",
      due: "2026-12-20",
      total: 100,
      payments: [
        { id: "pay1", date: "2026-12-02", amount: 15 },
        { id: "pay2", date: "2026-12-02", amount: 25 },
      ],
    },
  ];

  const stats = buildClientStats(reservations, products, "2026-12-05");
  assert.deepEqual(
    stats.payments.map((entry) => ({
      id: entry.id,
      productName: entry.productName,
      amount: entry.amount,
    })),
    [
      { id: "r1:pay2", productName: "Producto no disponible", amount: 25 },
      { id: "r1:pay1", productName: "Producto no disponible", amount: 15 },
    ],
  );
});
