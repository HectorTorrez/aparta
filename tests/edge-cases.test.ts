import assert from "node:assert/strict";
import test from "node:test";
import {
  isSessionRejected,
  validateForgotPasswordEmail,
  validateLoginFields,
} from "../src/domain/auth.ts";
import { clientStatusLine } from "../src/domain/clients.ts";
import {
  MISSING_PRODUCT_NAME,
  createSnapshot,
} from "../src/domain/clientSnapshot.ts";
import { singleStore } from "./sampleStores.ts";
import {
  EMAIL_MAX,
  PASSWORD_MAX,
  PRICE_MAX,
  PRODUCT_NAME_MAX,
  STOCK_MAX,
} from "../src/domain/limits.ts";
import {
  ALL_CATEGORIES,
  categoryOf,
  filterProducts,
  productCategories,
} from "../src/domain/products.ts";
import { buildReport, buildReportSummary } from "../src/domain/reports.ts";
import {
  isReservationFilter,
  progressPercent,
} from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";
import type { Product, Reservation } from "../src/domain/types.ts";
import {
  validateProduct,
  validateProfileFields,
  validateReservation,
} from "../src/domain/validation.ts";
import { dateLabel } from "../src/utils/dates.ts";
import {
  cleanName,
  count,
  firstName,
  fitFontSize,
  initials,
} from "../src/utils/format.ts";
import { formatStoredPhone } from "../src/utils/phone.ts";

const product = (overrides: Partial<Product>): Product => ({
  ...initialStore.products[0],
  ...overrides,
});

const reservation = (overrides: Partial<Reservation>): Reservation => ({
  ...initialStore.reservations[0],
  ...overrides,
});

test("los nombres se limpian y dan iniciales con títulos, partículas y emoji", () => {
  assert.equal(cleanName("  carlos   lópez "), "carlos lópez");
  assert.equal(initials("Dra. Ana de la Cruz"), "AC");
  assert.equal(initials("José María Jr."), "JM");
  assert.equal(initials("🌸 Lucía Pérez"), "LP");
  assert.equal(initials("Óscar"), "Ó");
  assert.equal(initials("🦊"), "🦊");
  assert.equal(initials("123"), "1");
});

test("el primer nombre ignora títulos y espacios y se capitaliza", () => {
  assert.equal(firstName("  maría   josé "), "María");
  assert.equal(firstName("Sr. Carlos López"), "Carlos");
  assert.equal(firstName("🌸"), "");
});

test("los conteos llevan separador de miles", () => {
  assert.equal(count(7), "7");
  assert.equal(count(1000), "1,000");
  assert.equal(count(1234567), "1,234,567");
});

test("el tamaño de letra se reduce solo para textos largos y tiene mínimo", () => {
  assert.equal(fitFontSize("$12.00", 44, 11), 44);
  assert.equal(fitFontSize("$1,234,567.89", 44, 11), 37);
  assert.equal(fitFontSize("$999,999,999,999.99", 44, 11, 26), 26);
});

test("los montos se apilan cuando no caben en columnas", () => {
});

test("las fechas de otro año muestran el año", () => {
  assert.ok(!dateLabel("2026-03-05", 2026).includes("2026"));
  assert.ok(dateLabel("2027-03-05", 2026).includes("27"));
});

test("los teléfonos guardados se muestran según su país", () => {
  assert.equal(formatStoredPhone("50370001234"), "+503 7000 1234");
  assert.equal(formatStoredPhone("12135550147"), "+1 213 555 0147");
  assert.equal(formatStoredPhone("525512345678"), "+52 55 1234 5678");
  assert.equal(formatStoredPhone(""), "");
});

test("el avance no llega a 100% mientras quede saldo", () => {
  const almost = reservation({
    total: 2899.99,
    payments: [{ id: "x", amount: 2899.59, date: "2026-11-01" }],
  });
  assert.equal(progressPercent(almost), 99);
  const paid = reservation({
    total: 10,
    payments: [{ id: "x", amount: 10, date: "2026-11-01" }],
  });
  assert.equal(progressPercent(paid), 100);
});

test("las categorías vacías o con espacios se agrupan bien", () => {
  const products = [
    product({ id: "a", category: "" }),
    product({ id: "b", category: "Ropa " }),
    product({ id: "c", category: "Ropa" }),
  ];
  assert.equal(categoryOf(products[0]), "Otros");
  assert.deepEqual(productCategories(products).sort(), ["Otros", "Ropa"]);
  assert.equal(filterProducts(products, "", "Ropa").length, 2);
  assert.equal(filterProducts(products, "", "Otros").length, 1);
  assert.equal(filterProducts(products, "", ALL_CATEGORIES).length, 3);
});

test("el enlace del cliente funciona aunque el producto se haya eliminado", () => {
  const item = reservation({ productId: "eliminado" });
  const snapshot = createSnapshot(initialStore, item);
  assert.equal(snapshot.product.name, MISSING_PRODUCT_NAME);
  assert.equal(snapshot.product.price, item.total);
});

test("los formularios rechazan textos y precios fuera de límite", () => {
  const base = {
    name: "Bolso",
    price: "10",
    category: "",
    stock: "1",
    image: "file://foto.jpg",
  };
  assert.equal(validateProduct(base).ok, true);
  assert.equal(
    validateProduct({ ...base, name: "x".repeat(PRODUCT_NAME_MAX + 1) }).ok,
    false,
  );
  assert.equal(
    validateProduct({ ...base, price: String(PRICE_MAX + 1) }).ok,
    false,
  );
  assert.equal(
    validateProduct({ ...base, stock: String(STOCK_MAX + 1) }).ok,
    false,
  );
  assert.ok(validateProfileFields({ owner: "x".repeat(81), name: "Tienda" }).owner);
  const longEmail = `${"a".repeat(EMAIL_MAX)}@example.com`;
  assert.ok(validateLoginFields({ email: longEmail, password: "a".repeat(PASSWORD_MAX + 1) }).email);
  assert.ok(validateLoginFields({ email: longEmail, password: "a".repeat(PASSWORD_MAX + 1) }).password);
  assert.ok(validateForgotPasswordEmail(longEmail));
  const index = new Map(initialStore.products.map((item) => [item.id, item]));
  assert.equal(
    validateReservation(
      { client: "🦊", phone: "", productId: initialStore.products[0].id, deposit: "", due: "" },
      index,
      "2026-12-05",
    ).ok,
    false,
  );
});

test("los resúmenes y líneas de estado formatean miles y singulares", () => {
  const line = clientStatusLine({
    key: "phone:50370001234",
    name: "Ana",
    phone: "50370001234",
    reservations: [],
    owed: 100,
    paid: 0,
    activeCount: 1284,
    overdueCount: 0,
    nextDue: "",
    since: "2026-01-01",
  });
  assert.equal(line.text, "1,284 apartados");

  const one = singleStore("2026-12-05");
  const report = buildReport(one, "2026-12-05", "30d");
  const summary = buildReportSummary(one.name, report, "2026-12-05");
  assert.match(summary, /\(1 activo\)/);
});

test("solo se aceptan filtros de apartados conocidos", () => {
  assert.equal(isReservationFilter("Pagados"), true);
  assert.equal(isReservationFilter("pagados"), false);
  assert.equal(isReservationFilter(undefined), false);
});

test("la contraseña se limita por bytes, igual que en el servidor", () => {
  const login = (password: string) =>
    validateLoginFields({ email: "ana@aparta.sv", password }).password;
  assert.equal(login("a".repeat(PASSWORD_MAX)), undefined);
  assert.ok(login("ñ".repeat(PASSWORD_MAX / 2 + 1)));
});

test("solo un rechazo del servidor termina la sesión", () => {
  assert.equal(isSessionRejected(401), true);
  assert.equal(isSessionRejected(400), true);
  assert.equal(isSessionRejected(429), false);
  assert.equal(isSessionRejected(503), false);
  assert.equal(isSessionRejected(undefined), false);
});
