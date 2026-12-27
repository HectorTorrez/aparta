import assert from "node:assert/strict";
import test from "node:test";
import {
  buildReservationSummary,
  FALLBACK_PRODUCT_NAME,
  FALLBACK_STORE_NAME,
  SUMMARY_PAYMENT_LIMIT,
  withPublicLink,
} from "../src/domain/clientSummary.ts";
import type { Product, Reservation } from "../src/domain/types.ts";

const YEAR = 2026;

const bag: Product = {
  id: "p1",
  name: "Bolsa de piel café",
  category: "Bolsas",
  price: 3200,
  image: "",
  stock: 0,
};

const reservation = (overrides: Partial<Reservation> = {}): Reservation => ({
  id: "A-001",
  client: "maría lópez",
  phone: "5215512345678",
  productId: "p1",
  total: 3200,
  payments: [
    { id: "x2", amount: 500, date: "2026-11-21" },
    { id: "x1", amount: 1500, date: "2026-11-07" },
  ],
  date: "2026-11-07",
  due: "2026-12-12",
  ...overrides,
});

const lines = (text: string) => text.split("\n");

test("el resumen saluda por nombre y muestra precio, abonado, saldo y entrega", () => {
  const text = buildReservationSummary("Boutique Lupita", reservation(), bag, YEAR);
  const rows = lines(text);
  assert.equal(
    rows[0],
    "Hola María, te compartimos el estado de tu apartado en Boutique Lupita.",
  );
  assert.ok(rows.includes("Producto: Bolsa de piel café"));
  assert.ok(rows.includes("Precio: $3,200.00"));
  assert.ok(rows.includes("Abonado: $2,000.00"));
  assert.ok(rows.includes("Resta: $1,200.00"));
  assert.ok(rows.some((row) => row.startsWith("Entrega: ")));
  assert.ok(!text.includes("http"));
});

test("los abonos aparecen del más antiguo al más reciente", () => {
  const rows = lines(buildReservationSummary("Tienda", reservation(), bag, YEAR));
  const first = rows.findIndex((row) => row.endsWith("$1,500.00"));
  const second = rows.findIndex((row) => row.endsWith("$500.00"));
  assert.ok(first > 0 && second > first);
});

test("con muchos abonos solo lista los últimos y resume los anteriores", () => {
  const payments = Array.from({ length: SUMMARY_PAYMENT_LIMIT + 2 }, (_, i) => ({
    id: `p${i}`,
    amount: 100,
    date: `2026-10-${String(i + 10).padStart(2, "0")}`,
  }));
  const rows = lines(
    buildReservationSummary("Tienda", reservation({ payments }), bag, YEAR),
  );
  assert.ok(rows.includes("- 2 abonos anteriores"));
  assert.equal(
    rows.filter((row) => row.startsWith("- ") && row.endsWith("$100.00")).length,
    SUMMARY_PAYMENT_LIMIT,
  );
});

test("un apartado liquidado avisa que está listo y uno entregado no muestra fecha", () => {
  const settled = reservation({
    payments: [{ id: "x", amount: 3200, date: "2026-11-07" }],
  });
  assert.ok(
    buildReservationSummary("Tienda", settled, bag, YEAR).includes(
      "Estado: pagado por completo, listo para entregar",
    ),
  );
  const delivered = buildReservationSummary(
    "Tienda",
    { ...settled, delivered: true },
    bag,
    YEAR,
  );
  assert.ok(delivered.includes("Estado: entregado"));
  assert.ok(!delivered.includes("Entrega: "));
});

test("sin nombre de tienda, producto ni abonos usa textos de respaldo", () => {
  const text = buildReservationSummary(
    "  ",
    reservation({ client: "", payments: [], due: "" }),
    undefined,
    YEAR,
  );
  assert.ok(text.startsWith(`Hola, te compartimos el estado de tu apartado en ${FALLBACK_STORE_NAME}.`));
  assert.ok(text.includes(`Producto: ${FALLBACK_PRODUCT_NAME}`));
  assert.ok(!text.includes("Abonos:"));
  assert.ok(text.includes("Resta: $3,200.00"));
});

test("el mensaje lleva el enlace del cliente cuando existe", () => {
  const url = "https://api.aparta.sv/public/apartados/abc";
  assert.ok(withPublicLink("Hola", url).endsWith(`\n${url}`));
  assert.equal(withPublicLink("Hola", null), "Hola");
});
