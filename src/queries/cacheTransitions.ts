import {
  addClient,
  addProduct,
  addReservation,
  cancelReservation,
  deleteProduct,
  markDelivered,
  recordPayment,
  updateClient,
  updateProductStock,
  updateProfile,
  type UpdateClientTransition,
} from "../domain/store.ts";
import type {
  Client,
  Payment,
  Product,
  Reservation,
  Store,
} from "../domain/types.ts";

export type StoreProfile = {
  name: string;
  owner: string;
};

const EMPTY_PROFILE: StoreProfile = { name: "", owner: "" };

const toStore = (
  profile: StoreProfile | undefined,
  products: Product[] | undefined,
  reservations: Reservation[] | undefined,
  clients?: Client[] | undefined,
): Store => ({
  name: profile?.name ?? EMPTY_PROFILE.name,
  owner: profile?.owner ?? EMPTY_PROFILE.owner,
  clients: clients ?? [],
  products: products ?? [],
  reservations: reservations ?? [],
});

export function applyProfileUpdate(
  previous: StoreProfile | undefined,
  profile: StoreProfile,
): StoreProfile {
  const base = previous ?? EMPTY_PROFILE;
  const next = updateProfile(toStore(base, undefined, undefined), profile);
  if (next.name === base.name && next.owner === base.owner) return base;
  return { name: next.name, owner: next.owner };
}

export function applyClientCreate(
  previous: Client[] | undefined,
  client: Client,
): Client[] {
  const base = previous ?? [];
  return addClient(toStore(undefined, undefined, undefined, base), client)
    .clients;
}

export function applyClientUpdate(
  previousClients: Client[] | undefined,
  previousReservations: Reservation[] | undefined,
  input: UpdateClientTransition,
): { clients: Client[]; reservations: Reservation[] } {
  const next = updateClient(
    toStore(undefined, undefined, previousReservations, previousClients),
    input,
  );
  return { clients: next.clients, reservations: next.reservations };
}

export function applyProductCreate(
  previous: Product[] | undefined,
  product: Product,
): Product[] {
  const base = previous ?? [];
  return addProduct(toStore(undefined, base, undefined), product).products;
}

export function applyProductStockUpdate(
  previous: Product[] | undefined,
  productId: string,
  stock: number,
): Product[] {
  const base = previous ?? [];
  return updateProductStock(
    toStore(undefined, base, undefined),
    productId,
    stock,
  ).products;
}

export function applyProductDelete(
  previous: Product[] | undefined,
  productId: string,
): Product[] {
  const base = previous ?? [];
  return deleteProduct(toStore(undefined, base, undefined), productId).products;
}

export function applyReservationCreate(
  previousProducts: Product[] | undefined,
  previousReservations: Reservation[] | undefined,
  reservation: Reservation,
  previousClients?: Client[] | undefined,
): { clients: Client[]; products: Product[]; reservations: Reservation[] } {
  const next = addReservation(
    toStore(undefined, previousProducts, previousReservations, previousClients),
    reservation,
  );
  return {
    clients: next.clients,
    products: next.products,
    reservations: next.reservations,
  };
}

export function applyReservationCancel(
  previousProducts: Product[] | undefined,
  previousReservations: Reservation[] | undefined,
  reservationId: string,
): { products: Product[]; reservations: Reservation[] } {
  const next = cancelReservation(
    toStore(undefined, previousProducts, previousReservations),
    reservationId,
  );
  return { products: next.products, reservations: next.reservations };
}

export function applyPaymentRecord(
  previous: Reservation[] | undefined,
  reservationId: string,
  payment: Payment,
): Reservation[] {
  const base = previous ?? [];
  return recordPayment(
    toStore(undefined, undefined, base),
    reservationId,
    payment,
  ).reservations;
}

export function applyMarkDelivered(
  previous: Reservation[] | undefined,
  reservationId: string,
  date: string,
): Reservation[] {
  const base = previous ?? [];
  return markDelivered(
    toStore(undefined, undefined, base),
    reservationId,
    date,
  ).reservations;
}
