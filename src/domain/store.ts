import { createPayment } from "./reservations.ts";
import type { ValidProduct, ValidReservation } from "./validation.ts";
import type { Payment, Product, Reservation, Store } from "./types.ts";

export function createProduct(input: ValidProduct, now: number): Product {
  return { id: `p${now}`, stock: 0, ...input };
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

export const addReservation = (
  store: Store,
  reservation: Reservation,
): Store => ({
  ...store,
  reservations: [reservation, ...store.reservations],
});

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

export const markDelivered = (store: Store, id: string) =>
  updateReservation(store, id, (reservation) =>
    reservation.delivered ? reservation : { ...reservation, delivered: true },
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
