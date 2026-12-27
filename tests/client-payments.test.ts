import assert from "node:assert/strict";
import test from "node:test";
import { clientPayments } from "../src/domain/clientPayments.ts";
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

test("lists every payment from newest to oldest with its product", () => {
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

  const payments = clientPayments(reservations, products);
  assert.deepEqual(
    payments.map((entry) => ({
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

  const payments = clientPayments(reservations, products);
  assert.deepEqual(
    payments.map((entry) => ({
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

test("puts payments without a valid date last", () => {
  const reservations: Reservation[] = [
    {
      id: "r1",
      client: "Ana Ruiz",
      phone: "",
      productId: "p1",
      date: "2026-12-01",
      due: "",
      total: 100,
      payments: [
        { id: "pay1", date: "sin fecha", amount: 10 },
        { id: "pay2", date: "2026-12-02", amount: 20 },
      ],
    },
  ];

  assert.deepEqual(
    clientPayments(reservations, products).map((entry) => entry.id),
    ["r1:pay2", "r1:pay1"],
  );
  assert.deepEqual(clientPayments([], products), []);
});
