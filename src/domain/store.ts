import { createPayment } from "./reservations.ts";
import type { ValidProduct, ValidReservation } from "./validation.ts";
import type { Payment, Product, Reservation, Store } from "./types.ts";

export function createProduct(input: ValidProduct, now: number): Product {
  return { id: `p${now}`, ...input };
}

export function createReservation(
  input: ValidReservation,
  today: string,
  now: number,
): Reservation {
  return {
    id: `AP-${String(now).slice(-6)}`,
    client: input.client,
    phone: input.phone,
    productId: input.product.id,
    total: input.product.price,
    date: today,
    due: input.due,
    payments:
      input.deposit > 0 ? [createPayment(input.deposit, today, now)] : [],
  };
}

export const addProduct = (store: Store, product: Product): Store => ({
  ...store,
  products: [...store.products, product],
});

export function updateProductStock(
  store: Store,
  productId: string,
  stock: number,
): Store {
  const nextStock = Math.max(0, Math.floor(stock));
  const index = store.products.findIndex((item) => item.id === productId);
  if (index === -1 || store.products[index].stock === nextStock) return store;
  const products = store.products.slice();
  products[index] = { ...products[index], stock: nextStock };
  return { ...store, products };
}

export function deleteProduct(store: Store, productId: string): Store {
  const products = store.products.filter((item) => item.id !== productId);
  return products.length === store.products.length
    ? store
    : { ...store, products };
}

export function cancelReservation(store: Store, reservationId: string): Store {
  const target = store.reservations.find((item) => item.id === reservationId);
  if (!target) return store;
  const reservations = store.reservations.filter(
    (item) => item.id !== reservationId,
  );
  if (target.delivered) return { ...store, reservations };
  const productIndex = store.products.findIndex(
    (item) => item.id === target.productId,
  );
  if (productIndex === -1) return { ...store, reservations };
  const products = store.products.slice();
  products[productIndex] = {
    ...products[productIndex],
    stock: products[productIndex].stock + 1,
  };
  return { ...store, products, reservations };
}

export function addReservation(store: Store, reservation: Reservation): Store {
  const index = store.products.findIndex(
    (product) => product.id === reservation.productId,
  );
  if (index === -1 || store.products[index].stock <= 0) {
    return {
      ...store,
      reservations: [reservation, ...store.reservations],
    };
  }
  const products = store.products.slice();
  products[index] = {
    ...products[index],
    stock: Math.max(0, products[index].stock - 1),
  };
  return {
    ...store,
    products,
    reservations: [reservation, ...store.reservations],
  };
}

function updateReservation(
  store: Store,
  id: string,
  update: (reservation: Reservation) => Reservation,
): Store {
  const index = store.reservations.findIndex((item) => item.id === id);
  if (index === -1) return store;
  const reservations = store.reservations.slice();
  reservations[index] = update(reservations[index]);
  return { ...store, reservations };
}

export const recordPayment = (store: Store, id: string, payment: Payment) =>
  updateReservation(store, id, (reservation) => ({
    ...reservation,
    payments: [...reservation.payments, payment],
  }));

export const markDelivered = (store: Store, id: string, date: string) =>
  updateReservation(store, id, (reservation) =>
    reservation.delivered
      ? reservation
      : { ...reservation, delivered: true, deliveredAt: date },
  );

export const updateProfile = (
  store: Store,
  profile: { name: string; owner: string },
): Store =>
  store.name === profile.name && store.owner === profile.owner
    ? store
    : { ...store, ...profile };

export function parseStoredStore(raw: string): Store {
  const data = JSON.parse(raw);
  if (
    !data ||
    !Array.isArray(data.products) ||
    !Array.isArray(data.reservations) ||
    typeof data.name !== "string" ||
    typeof data.owner !== "string"
  )
    throw new Error("Datos guardados inválidos");
  return data;
}
