import { cleanName } from "../utils/format.ts";
import { storedPhone } from "../utils/phone.ts";
import { clientKey } from "./clients.ts";
import { STOCK_MAX } from "./limits.ts";
import { balance, createPayment } from "./reservations.ts";
import type {
  ValidClient,
  ValidProduct,
  ValidReservation,
} from "./validation.ts";
import type { Client, Payment, Product, Reservation, Store } from "./types.ts";

export function createClient(
  input: ValidClient,
  today: string,
  now: number,
): Client {
  return {
    id: `c${now}`,
    name: cleanName(input.name),
    phone: storedPhone(input.phone),
    createdAt: today,
  };
}

export function createProduct(input: ValidProduct, now: number): Product {
  return { id: `p${now}`, ...input };
}

export function createReservation(
  input: ValidReservation,
  today: string,
  now: number,
  existingIds?: ReadonlySet<string>,
): Reservation {
  const baseId = `AP-${String(now).slice(-6)}`;
  let id = baseId;
  if (existingIds?.has(id)) {
    let suffix = 1;
    while (existingIds.has(`${baseId}-${suffix}`)) {
      suffix += 1;
    }
    id = `${baseId}-${suffix}`;
  }
  return {
    id,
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

export function addClient(store: Store, client: Client): Store {
  const phone = storedPhone(client.phone);
  const name = cleanName(client.name);
  if (!phone || !name) return store;
  const duplicate =
    store.clients.some((item) => storedPhone(item.phone) === phone) ||
    store.reservations.some((item) => storedPhone(item.phone) === phone);
  if (duplicate) return store;
  return {
    ...store,
    clients: [...store.clients, { ...client, name, phone }],
  };
}

export type UpdateClientTransition = {
  id?: string;
  previousKey: string;
  name: string;
  phone: string;
  createdAt?: string;
  now?: number;
};

export function updateClient(
  store: Store,
  input: UpdateClientTransition,
): Store {
  const nextName = cleanName(input.name);
  const nextPhone = storedPhone(input.phone);
  if (!nextName || !nextPhone) return store;

  const existingIndex = store.clients.findIndex(
    (item) =>
      (input.id !== undefined && item.id === input.id) ||
      clientKey(item) === input.previousKey,
  );
  const existing = existingIndex !== -1 ? store.clients[existingIndex] : undefined;

  const conflictsClient = store.clients.some(
    (item, idx) =>
      idx !== existingIndex && storedPhone(item.phone) === nextPhone,
  );
  const conflictsReservation = store.reservations.some(
    (item) =>
      clientKey(item) !== input.previousKey &&
      storedPhone(item.phone) === nextPhone,
  );
  if (conflictsClient || conflictsReservation) return store;

  let reservations = store.reservations;
  let reservationsChanged = false;
  let earliestDate = "";
  for (const item of store.reservations) {
    if (clientKey(item) === input.previousKey) {
      if (item.date && (!earliestDate || item.date < earliestDate)) {
        earliestDate = item.date;
      }
      if (item.client !== nextName || storedPhone(item.phone) !== nextPhone) {
        reservationsChanged = true;
      }
    }
  }
  if (reservationsChanged) {
    reservations = store.reservations.map((item) =>
      clientKey(item) === input.previousKey
        ? { ...item, client: nextName, phone: nextPhone }
        : item,
    );
  }

  let clients = store.clients;
  if (existing) {
    if (existing.name !== nextName || storedPhone(existing.phone) !== nextPhone) {
      clients = store.clients.slice();
      clients[existingIndex] = {
        ...existing,
        name: nextName,
        phone: nextPhone,
      };
    }
  } else {
    const created: Client = {
      id: input.id ?? `c${input.now ?? Date.now()}`,
      name: nextName,
      phone: nextPhone,
      createdAt: input.createdAt ?? earliestDate,
    };
    clients = [...store.clients, created];
  }

  if (clients === store.clients && reservations === store.reservations) {
    return store;
  }
  return { ...store, clients, reservations };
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
  if (!Number.isFinite(stock)) return store;
  const nextStock = Math.min(STOCK_MAX, Math.max(0, Math.floor(stock)));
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
  const targetIndex = store.reservations.findIndex(
    (item) => item.id === reservationId,
  );
  if (targetIndex === -1) return store;
  const target = store.reservations[targetIndex];
  const reservations = store.reservations.slice();
  reservations.splice(targetIndex, 1);
  if (target.delivered) return { ...store, reservations };
  const productIndex = store.products.findIndex(
    (item) => item.id === target.productId,
  );
  if (productIndex === -1) return { ...store, reservations };
  const products = store.products.slice();
  products[productIndex] = {
    ...products[productIndex],
    stock: Math.min(STOCK_MAX, products[productIndex].stock + 1),
  };
  return { ...store, products, reservations };
}

export function addReservation(store: Store, reservation: Reservation): Store {
  if (store.reservations.some((item) => item.id === reservation.id)) {
    return store;
  }
  const index = store.products.findIndex(
    (product) => product.id === reservation.productId,
  );
  if (index !== -1 && store.products[index].stock <= 0) {
    return store;
  }
  const phone = storedPhone(reservation.phone);
  const needsClient =
    phone.length > 0 &&
    !store.clients.some((item) => storedPhone(item.phone) === phone);
  const clients = needsClient
    ? [
        ...store.clients,
        {
          id: `c-res-${reservation.id}`,
          name: cleanName(reservation.client),
          phone,
          createdAt: reservation.date,
        },
      ]
    : store.clients;

  if (index === -1) {
    return {
      ...store,
      clients,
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
    clients,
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
  const current = store.reservations[index];
  const next = update(current);
  if (next === current) return store;
  const reservations = store.reservations.slice();
  reservations[index] = next;
  return { ...store, reservations };
}

export function recordPayment(store: Store, id: string, payment: Payment): Store {
  if (!Number.isFinite(payment.amount) || payment.amount <= 0) return store;
  return updateReservation(store, id, (reservation) => {
    const remaining = balance(reservation);
    if (reservation.delivered || remaining <= 0 || payment.amount > remaining) {
      return reservation;
    }
    return {
      ...reservation,
      payments: [...reservation.payments, payment],
    };
  });
}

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
  return {
    name: data.name,
    owner: data.owner,
    clients: Array.isArray(data.clients) ? data.clients : [],
    products: data.products,
    reservations: data.reservations,
  };
}
