import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMonthlyClosing,
  oldestClosingMonth,
  paymentsCsv,
  reservationsCsv,
  shiftMonth,
} from "../src/domain/monthlyClosing.ts";
import type { Product, Reservation } from "../src/domain/types.ts";

const product: Product = {
  id: "p1",
  name: 'Bolso "Luna", café',
  category: "Bolsos",
  price: 50,
  image: "",
  stock: 1,
};
const products = new Map([[product.id, product]]);
const reservations: Reservation[] = [
  {
    id: "AP-1",
    client: "=HYPERLINK(1)",
    phone: "50370001234",
    productId: "p1",
    total: 50,
    date: "2026-11-20",
    due: "2026-12-20",
    payments: [
      { id: "a", amount: 20.1, date: "2026-11-20" },
      { id: "c", amount: 9.7, date: "2026-12-15" },
      { id: "b", amount: 20.2, date: "2026-12-02" },
    ],
    delivered: true,
    deliveredAt: "2026-12-16",
  },
  {
    id: "AP-2",
    client: "Ana",
    phone: "",
    productId: "borrado",
    total: 30,
    date: "2026-12-05",
    due: "",
    payments: [],
  },
];

test("shiftMonth cruza el cambio de año", () => {
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(oldestClosingMonth("2026-12-27"), "2026-01");
});

test("buildMonthlyClosing separa el mes elegido del anterior", () => {
  const closing = buildMonthlyClosing(reservations, "2026-12");
  assert.deepEqual(closing.current, {
    collected: 29.9,
    paymentCount: 2,
    reservationCount: 1,
    reservedTotal: 30,
    deliveredCount: 1,
  });
  assert.equal(closing.previous.collected, 20.1);
  assert.equal(closing.previous.reservedTotal, 50);
  assert.equal(closing.label, "Diciembre de 2026");
});

test("paymentsCsv ordena por fecha, escapa comillas y neutraliza fórmulas", () => {
  const lines = paymentsCsv(reservations, products, "2026-12").trim().split("\r\n");
  assert.equal(lines.length, 3);
  assert.equal(
    lines[1],
    "2026-12-02,AP-1,'=HYPERLINK(1),50370001234,\"Bolso \"\"Luna\"\", café\",20.20",
  );
});

test("reservationsCsv incluye saldo, estado y productos eliminados", () => {
  const csv = reservationsCsv(reservations, products);
  assert.ok(csv.startsWith("\uFEFFApartado,"));
  assert.match(csv, /50\.00,50\.00,0\.00,Entregado/);
  assert.match(csv, /AP-2,2026-12-05,,Ana,,Producto no disponible,30\.00,0\.00,30\.00,En curso/);
});
