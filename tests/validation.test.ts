import assert from "node:assert/strict";
import test from "node:test";
import { indexProducts } from "../src/domain/products.ts";
import { initialStore } from "../src/domain/seed.ts";
import {
  firstFieldError,
  hasFieldErrors,
  validateClient,
  validateClientFields,
  validatePayment,
  validatePaymentField,
  validateProduct,
  validateProductFields,
  validateProfile,
  validateProfileFields,
  validateReservation,
  validateReservationFields,
} from "../src/domain/validation.ts";
import { parseAmount } from "../src/utils/numbers.ts";

const products = indexProducts(initialStore.products);
const today = "2026-11-08";
const reservationInput = {
  client: "  María  ",
  phone: "70001234",
  productId: "p1",
  deposit: "20",
  due: "2026-11-20",
};

test("los montos aceptan punto o coma decimal y rechazan texto", () => {
  assert.equal(parseAmount("35.50"), 35.5);
  assert.equal(parseAmount("35,50"), 35.5);
  assert.equal(parseAmount(" 1 200 "), 1200);
  assert.equal(parseAmount(".5"), 0.5);
  assert.ok(Number.isNaN(parseAmount("")));
  assert.ok(Number.isNaN(parseAmount("abc")));
  assert.ok(Number.isNaN(parseAmount("-5")));
  assert.ok(Number.isNaN(parseAmount("1e3")));
});

test("un producto válido se limpia y usa la categoría por defecto", () => {
  assert.deepEqual(
    validateProduct({
      name: " Gorra ",
      price: "12,5",
      category: " ",
      image: "file:///a.jpg",
    }),
    {
      ok: true,
      value: {
        name: "Gorra",
        price: 12.5,
        category: "Otros",
        image: "file:///a.jpg",
        stock: 1,
      },
    },
  );
  assert.deepEqual(
    validateProduct({
      name: "Gorra",
      price: "12",
      category: "Ropa",
      image: "file:///a.jpg",
      stock: "5",
    }),
    {
      ok: true,
      value: {
        name: "Gorra",
        price: 12,
        category: "Ropa",
        image: "file:///a.jpg",
        stock: 5,
      },
    },
  );
  assert.equal(
    validateProduct({
      name: "Gorra",
      price: "12",
      category: "Ropa",
      image: "file:///a.jpg",
      stock: "0",
    }).ok,
    false,
  );
});

test("un producto incompleto explica qué falta", () => {
  const base = { name: "Gorra", price: "12", category: "", image: "x" };
  assert.deepEqual(validateProduct({ ...base, name: " " }), {
    ok: false,
    error: "Escribe el nombre del producto.",
  });
  assert.deepEqual(validateProduct({ ...base, price: "0" }), {
    ok: false,
    error: "Escribe un precio mayor a cero.",
  });
  assert.deepEqual(validateProduct({ ...base, price: "abc" }), {
    ok: false,
    error: "Escribe un precio mayor a cero.",
  });
  assert.equal(validateProduct({ ...base, image: "" }).ok, false);
  assert.equal(
    validateProduct({
      ...base,
      images: ["a.jpg", "b.jpg", "c.jpg"],
    }).ok,
    true,
  );
  assert.equal(
    validateProduct({
      ...base,
      images: ["a.jpg", "b.jpg", "c.jpg", "d.jpg"],
    }).ok,
    false,
  );
});

test("un apartado válido normaliza cliente, teléfono y abono", () => {
  const result = validateReservation(reservationInput, products, today);
  assert.ok(result.ok);
  assert.equal(result.value.client, "María");
  assert.equal(result.value.phone, "50370001234");
  assert.equal(result.value.deposit, 20);
  assert.equal(result.value.product.id, "p1");
});

test("un apartado sin abono ni teléfono ni fecha es válido", () => {
  const result = validateReservation(
    { ...reservationInput, deposit: "", phone: "", due: "" },
    products,
    today,
  );
  assert.ok(result.ok);
  assert.equal(result.value.deposit, 0);
  assert.equal(result.value.phone, "");
});

test("un apartado inválido devuelve el error correspondiente", () => {
  const error = (overrides: Partial<typeof reservationInput>) => {
    const result = validateReservation(
      { ...reservationInput, ...overrides },
      products,
      today,
    );
    return result.ok ? null : result.error;
  };
  assert.match(error({ client: " " })!, /nombre del cliente/);
  assert.match(error({ productId: "nope" })!, /elige un producto/);
  assert.match(error({ deposit: "121" })!, /entre \$0/);
  assert.match(error({ deposit: "abc" })!, /entre \$0/);
  assert.match(error({ due: "2026-11-07" })!, /a partir de hoy/);
  assert.match(error({ due: "2026-02-30" })!, /a partir de hoy/);
  assert.match(error({ phone: "7000" })!, /WhatsApp válido/);
  assert.equal(error({ phone: "+12135550147" }), null);
  assert.equal(error({ phone: "+525512345678" }), null);
  assert.equal(error({ phone: "+34612345678" }), null);
  assert.equal(error({ due: today }), null);
  assert.equal(error({ deposit: "120" }), null);
});

test("un abono debe ser positivo y no mayor al saldo", () => {
  const reservation = initialStore.reservations[0];
  assert.deepEqual(validatePayment("60", reservation), { ok: true, value: 60 });
  assert.deepEqual(validatePayment("10,25", reservation), {
    ok: true,
    value: 10.25,
  });
  assert.equal(validatePayment("60.01", reservation).ok, false);
  assert.equal(validatePayment("0", reservation).ok, false);
  assert.equal(validatePayment("", reservation).ok, false);
});

test("el perfil requiere ambos nombres", () => {
  assert.deepEqual(validateProfile({ owner: " Val ", name: " Tienda " }), {
    ok: true,
    value: { owner: "Val", name: "Tienda" },
  });
  assert.deepEqual(validateProfile({ owner: "", name: "Tienda" }), {
    ok: false,
    error: "Completa ambos nombres.",
  });
});

test("la validación por campo identifica cada error de forma independiente", () => {
  const reservationErrors = validateReservationFields(
    {
      client: "A",
      phone: "7000",
      productId: "missing",
      deposit: "abc",
      due: "2026-11-01",
    },
    products,
    today,
  );
  assert.equal(hasFieldErrors(reservationErrors), true);
  assert.ok(reservationErrors.client);
  assert.ok(reservationErrors.phone);
  assert.ok(reservationErrors.productId);
  assert.ok(reservationErrors.deposit);
  assert.ok(reservationErrors.due);

  const validErrors = validateReservationFields(
    reservationInput,
    products,
    today,
  );
  assert.equal(hasFieldErrors(validErrors), false);

  const productErrors = validateProductFields({
    name: "",
    price: "",
    category: "",
    image: "",
  });
  assert.ok(productErrors.name);
  assert.ok(productErrors.price);
  assert.ok(productErrors.image);

  assert.ok(validatePaymentField("", initialStore.reservations[0]));
  assert.equal(validatePaymentField("10", initialStore.reservations[0]), undefined);

  const profileErrors = validateProfileFields({ owner: "", name: "" });
  assert.ok(profileErrors.owner);
  assert.ok(profileErrors.name);
});

test("validar un cliente exige nombre, teléfono válido y rechaza teléfonos duplicados", () => {
  const existing = new Set(["50370001234", "50370005678"]);

  const created = validateClient(
    { name: "  Sofía   Gómez ", phone: "+503 7111 2222" },
    existing,
  );
  assert.deepEqual(created, {
    ok: true,
    value: { name: "Sofía Gómez", phone: "50371112222" },
  });

  const missingPhone = validateClientFields({ name: "Sofía", phone: "" }, existing);
  assert.ok(missingPhone.phone);

  const shortName = validateClientFields({ name: "A", phone: "+503 7111 2222" }, existing);
  assert.ok(shortName.name);

  const duplicateCreate = validateClient(
    { name: "Otra María", phone: "+503 7000 1234" },
    existing,
  );
  assert.equal(duplicateCreate.ok, false);
  if (!duplicateCreate.ok) {
    assert.match(duplicateCreate.error, /Ya existe un cliente/);
  }

  const samePhoneEdit = validateClient(
    { name: "María Editada", phone: "+503 7000 1234" },
    existing,
    "50370001234",
  );
  assert.equal(samePhoneEdit.ok, true);

  const conflictEdit = validateClient(
    { name: "María Editada", phone: "+503 7000 5678" },
    existing,
    "50370001234",
  );
  assert.equal(conflictEdit.ok, false);
  if (!conflictEdit.ok) {
    assert.match(conflictEdit.error, /Ya existe otro cliente/);
  }
});

test("firstFieldError devuelve el primer mensaje respetando el orden indicado", () => {
  const errors = {
    name: "Falta el nombre.",
    price: "Falta el precio.",
    image: "Falta la foto.",
  };
  assert.equal(
    firstFieldError(errors, ["image", "name", "price"]),
    "Falta la foto.",
  );
  assert.equal(
    firstFieldError({ name: undefined, price: "Falta el precio." }, [
      "name",
      "price",
    ]),
    "Falta el precio.",
  );
  assert.equal(firstFieldError({ name: undefined, price: undefined }), undefined);
});
