import assert from "node:assert/strict";
import test from "node:test";
import { createSnapshot, parseSnapshot } from "../src/domain/clientSnapshot.ts";
import { CATEGORY_MAX, STOCK_MAX } from "../src/domain/limits.ts";
import {
  countReservationsByFilter,
  matchesFilter,
} from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";
import {
  addReservation,
  cancelReservation,
  createReservation,
  markDelivered,
  recordPayment,
  updateProductStock,
} from "../src/domain/store.ts";
import {
  validateProduct,
  validateProductFields,
  validateProfile,
} from "../src/domain/validation.ts";
import {
  dateLabel,
  dateTimeLabel,
  longDateLabel,
  monthLabel,
} from "../src/utils/dates.ts";
import { parseAmount, sanitizeDecimalInput } from "../src/utils/numbers.ts";
import {
  isValidPhone,
  sanitizePhoneForLink,
  storedPhone,
} from "../src/utils/phone.ts";

test("parseSnapshot rechaza fechas inválidas, URIs no HTTP y hashes excesivos", () => {
  const basePayload = {
    store: "Tienda",
    generated: "2026-01-01T00:00:00Z",
    reservation: {
      id: "AP-1",
      client: "Ana",
      phone: "",
      productId: "p1",
      total: 50,
      date: "2026-05-01",
      due: "2026-05-10",
      payments: [],
    },
    product: {
      id: "p1",
      name: "Bolso",
      category: "",
      price: 50,
      image: "https://example.com/a.jpg",
      stock: 0,
    },
  };
  const encode = (payload: unknown) =>
    `#apartado=${encodeURIComponent(JSON.stringify(payload))}`;

  assert.notEqual(parseSnapshot(encode(basePayload)), null);
  assert.equal(
    parseSnapshot(
      encode({
        ...basePayload,
        reservation: { ...basePayload.reservation, date: "not-a-date" },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(
      encode({
        ...basePayload,
        reservation: { ...basePayload.reservation, due: "2026-02-30" },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(
      encode({
        ...basePayload,
        product: { ...basePayload.product, image: "javascript:alert(1)" },
      }),
    ),
    null,
  );
  assert.equal(
    parseSnapshot(`#apartado=${"a".repeat(20_000)}`),
    null,
  );
});

test("createSnapshot omite teléfono del cliente y stock interno", () => {
  const snapshot = createSnapshot(initialStore, initialStore.reservations[0]);
  assert.equal(snapshot.reservation.phone, "");
  assert.equal(snapshot.product.stock, 0);
});

test("los formateadores de fecha no lanzan errores con fechas inválidas", () => {
  assert.equal(dateLabel("not-a-date"), "");
  assert.equal(longDateLabel(""), "");
  assert.equal(monthLabel("invalid"), "");
  assert.equal(dateTimeLabel("invalid"), "");
});

test("parseAmount y sanitizeDecimalInput respetan separadores de miles", () => {
  assert.equal(parseAmount("1,200"), 1200);
  assert.equal(parseAmount("1,200.50"), 1200.5);
  assert.equal(parseAmount("1,000,000"), 1000000);
  assert.equal(parseAmount("35,50"), 35.5);
  assert.equal(sanitizeDecimalInput("1,200"), "1200");
  assert.equal(sanitizeDecimalInput("$1,200.50"), "1200.50");
  assert.equal(sanitizeDecimalInput("35,50"), "35.50");
});

test("la validación telefónica rechaza ceros y sanitiza números para enlaces", () => {
  assert.equal(isValidPhone("00000000000"), false);
  assert.equal(storedPhone("00000000000"), "");
  assert.equal(sanitizePhoneForLink("+503 7000-1234"), "50370001234");
  assert.equal(sanitizePhoneForLink("50370001234?text=hi"), "50370001234");
  assert.equal(sanitizePhoneForLink("000000000"), "");
  assert.equal(sanitizePhoneForLink("123"), "");
});

test("las transiciones de store protegen stock, colisiones de folio y sobrepagos", () => {
  const baseStore = {
    name: "Tienda",
    owner: "Val",
    clients: [],
    products: [
      {
        id: "p1",
        name: "Zapato",
        category: "Calzado",
        price: 50,
        image: "https://example.com/a.jpg",
        stock: 2,
      },
    ],
    reservations: [],
  };

  assert.equal(updateProductStock(baseStore, "p1", Number.NaN), baseStore);
  assert.equal(updateProductStock(baseStore, "p1", Number.POSITIVE_INFINITY), baseStore);
  assert.equal(
    updateProductStock(baseStore, "p1", STOCK_MAX + 50).products[0].stock,
    STOCK_MAX,
  );

  const zeroStore = updateProductStock(baseStore, "p1", 0);
  const res = createReservation(
    {
      client: "Ana",
      phone: "50370000001",
      product: zeroStore.products[0],
      deposit: 0,
      due: "",
    },
    "2026-05-01",
    1700000123456,
  );
  assert.equal(addReservation(zeroStore, res), zeroStore);

  const r1 = createReservation(
    {
      client: "Ana",
      phone: "50370000001",
      product: baseStore.products[0],
      deposit: 0,
      due: "",
    },
    "2026-05-01",
    1700000123456,
  );
  const r2 = createReservation(
    {
      client: "Bea",
      phone: "50370000002",
      product: baseStore.products[0],
      deposit: 0,
      due: "",
    },
    "2026-05-01",
    1700001123456,
    new Set([r1.id]),
  );
  assert.notEqual(r1.id, r2.id);

  const sWithOne = addReservation(baseStore, r1);
  assert.equal(addReservation(sWithOne, r1), sWithOne);

  const paidFull = recordPayment(sWithOne, r1.id, {
    id: "pay-1",
    amount: 50,
    date: "2026-05-01",
  });
  const overpaid = recordPayment(paidFull, r1.id, {
    id: "pay-2",
    amount: 50,
    date: "2026-05-01",
  });
  assert.equal(overpaid, paidFull);

  const sWithTwo = addReservation(sWithOne, r2);
  const afterCancelOne = cancelReservation(sWithTwo, r1.id);
  assert.equal(afterCancelOne.reservations.length, 1);
  assert.equal(afterCancelOne.reservations[0].id, r2.id);
});

test("matchesFilter excluye entregados del filtro En curso", () => {
  const active = initialStore.reservations[0];
  const deliveredUnpaid = markDelivered(initialStore, active.id, "2026-11-09");
  const target = deliveredUnpaid.reservations[0];
  assert.equal(matchesFilter(target, "En curso"), false);
  assert.equal(matchesFilter(target, "Entregados"), true);
  const counts = countReservationsByFilter([target]);
  assert.equal(counts["En curso"], 0);
  assert.equal(counts.Entregados, 1);
});

test("validateProduct y validateProductFields coinciden en longitud mínima y categoría", () => {
  const shortName = {
    name: "X",
    price: "10",
    category: "",
    image: "https://example.com/a.jpg",
    stock: "1",
  };
  assert.equal(validateProduct(shortName).ok, false);
  assert.ok(validateProductFields(shortName).name);

  const longCategory = {
    name: "Gorra",
    price: "10",
    category: "a".repeat(CATEGORY_MAX + 1),
    image: "https://example.com/a.jpg",
    stock: "1",
  };
  assert.equal(validateProduct(longCategory).ok, false);
  assert.ok(validateProductFields(longCategory).category);

  const badProfile = validateProfile({
    owner: "Ana",
    name: "b".repeat(100),
  });
  assert.equal(badProfile.ok, false);
});
