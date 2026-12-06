import assert from "node:assert/strict";
import test from "node:test";
import { balance } from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";
import {
  addClient,
  addProduct,
  addReservation,
  cancelReservation,
  createClient,
  createProduct,
  createReservation,
  deleteProduct,
  markDelivered,
  parseStoredStore,
  recordPayment,
  updateClient,
  updateProductStock,
  updateProfile,
} from "../src/domain/store.ts";

test("crear un apartado usa el precio del producto y registra el primer abono", () => {
  const product = initialStore.products[0];
  const reservation = createReservation(
    { client: "Ana", phone: "", product, deposit: 20, due: "" },
    "2026-11-08",
    1731000123456,
  );
  assert.equal(reservation.id, "AP-123456");
  assert.equal(reservation.total, product.price);
  assert.equal(reservation.productId, product.id);
  assert.deepEqual(reservation.payments, [
    { id: "1731000123456", amount: 20, date: "2026-11-08" },
  ]);
  assert.equal(balance(reservation), 100);
});

test("un apartado sin abono empieza sin pagos", () => {
  const reservation = createReservation(
    {
      client: "Ana",
      phone: "",
      product: initialStore.products[0],
      deposit: 0,
      due: "",
    },
    "2026-11-08",
    1,
  );
  assert.deepEqual(reservation.payments, []);
});

test("los apartados nuevos van primero y los productos nuevos al final", () => {
  const reservation = { ...initialStore.reservations[0], id: "AP-NEW" };
  const afterReservation = addReservation(initialStore, reservation);
  assert.equal(afterReservation.reservations[0].id, "AP-NEW");
  assert.equal(afterReservation.products[0].stock, initialStore.products[0].stock - 1);
  assert.equal(afterReservation.products[1], initialStore.products[1]);
  const product = createProduct(
    { name: "Gorra", price: 10, category: "Otros", image: "x", stock: 1 },
    5,
  );
  const next = addProduct(initialStore, product);
  assert.deepEqual(next.products.at(-1), {
    id: "p5",
    stock: 1,
    name: "Gorra",
    price: 10,
    category: "Otros",
    image: "x",
  });
  assert.equal(initialStore.products.length, 6);
});

test("registrar un abono solo reemplaza el apartado afectado", () => {
  const before = structuredClone(initialStore);
  const next = recordPayment(initialStore, "AP-1023", {
    id: "z",
    amount: 30,
    date: "2026-11-08",
  });
  assert.equal(balance(next.reservations[1]), 0);
  assert.notEqual(next.reservations[1], initialStore.reservations[1]);
  next.reservations.forEach((item, index) => {
    if (index !== 1) assert.equal(item, initialStore.reservations[index]);
  });
  assert.equal(next.products, initialStore.products);
  assert.deepEqual(initialStore, before);
});

test("acciones sobre un apartado inexistente no cambian el negocio", () => {
  assert.equal(
    recordPayment(initialStore, "nope", {
      id: "z",
      amount: 1,
      date: "2026-11-08",
    }),
    initialStore,
  );
  assert.equal(markDelivered(initialStore, "nope", "2026-11-08"), initialStore);
});

test("marcar como entregado es idempotente", () => {
  const once = markDelivered(initialStore, "AP-1022", "2026-11-08");
  assert.equal(once.reservations[2].delivered, true);
  assert.equal(once.reservations[2].deliveredAt, "2026-11-08");
  assert.equal(
    markDelivered(once, "AP-1022", "2026-11-09").reservations[2],
    once.reservations[2],
  );
});

test("guardar el mismo perfil no produce un negocio nuevo", () => {
  assert.equal(
    updateProfile(initialStore, {
      name: initialStore.name,
      owner: initialStore.owner,
    }),
    initialStore,
  );
  assert.equal(
    updateProfile(initialStore, { name: "Otra", owner: "Val" }).name,
    "Otra",
  );
});

test("los datos guardados se validan al cargarlos", () => {
  assert.deepEqual(
    parseStoredStore(JSON.stringify(initialStore)),
    initialStore,
  );
  assert.throws(() => parseStoredStore("null"), /inválidos/);
  assert.throws(() => parseStoredStore('{"name":"x"}'), /inválidos/);
  assert.throws(() => parseStoredStore("{roto"));
});

test("actualizar stock y eliminar producto mantienen inmutables los demás", () => {
  const restocked = updateProductStock(initialStore, "p1", 15);
  assert.equal(restocked.products[0].stock, 15);
  assert.equal(restocked.products[1], initialStore.products[1]);
  assert.equal(updateProductStock(initialStore, "p1", 8), initialStore);

  const deleted = deleteProduct(initialStore, "p1");
  assert.equal(deleted.products.length, initialStore.products.length - 1);
  assert.equal(deleteProduct(initialStore, "nope"), initialStore);
});

test("cancelar un apartado no entregado devuelve 1 unidad al stock", () => {
  const active = initialStore.reservations[0];
  const afterCancel = cancelReservation(initialStore, active.id);
  assert.equal(
    afterCancel.reservations.length,
    initialStore.reservations.length - 1,
  );
  assert.equal(afterCancel.products[0].stock, initialStore.products[0].stock + 1);

  const delivered = initialStore.reservations.find((item) => item.delivered)!;
  const afterDeliveredCancel = cancelReservation(initialStore, delivered.id);
  assert.equal(afterDeliveredCancel.products, initialStore.products);
});

test("crear y editar clientes deduplica por teléfono y actualiza sus apartados inmutablemente", () => {
  const created = createClient(
    { name: "  Rosa   Pérez ", phone: "+503 7999 0000" },
    "2026-12-05",
    123,
  );
  assert.deepEqual(created, {
    id: "c123",
    name: "Rosa Pérez",
    phone: "50379990000",
    createdAt: "2026-12-05",
  });

  const withClient = addClient(initialStore, created);
  assert.equal(withClient.clients.length, initialStore.clients.length + 1);
  assert.equal(addClient(withClient, { ...created, id: "c999" }), withClient);

  const maria = initialStore.clients[0];
  const updated = updateClient(withClient, {
    id: maria.id,
    previousKey: `phone:${maria.phone}`,
    name: "María Fernanda",
    phone: "50378887777",
  });
  assert.equal(updated.clients[0].name, "María Fernanda");
  assert.equal(updated.clients[0].phone, "50378887777");
  assert.equal(updated.clients[1], withClient.clients[1]);
  assert.equal(updated.reservations[0].client, "María Fernanda");
  assert.equal(updated.reservations[0].phone, "50378887777");
  assert.equal(updated.reservations[1], withClient.reservations[1]);

  const conflicting = updateClient(updated, {
    id: maria.id,
    previousKey: "phone:50378887777",
    name: "María Fernanda",
    phone: initialStore.clients[1].phone,
  });
  assert.equal(conflicting, updated);
});
