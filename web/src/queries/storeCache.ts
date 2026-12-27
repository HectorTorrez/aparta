import type {
  Client,
  Product,
  Reservation,
  Store,
} from "@domain/types";
import type { QueryScope } from "@queries/keys";
import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../src/queries/keys.ts";

export type StoreProfile = Pick<Store, "name" | "owner">;

export function readStore(
  client: QueryClient,
  scope: QueryScope,
): Store | undefined {
  const profile = client.getQueryData<StoreProfile>(
    queryKeys.profile.detail(scope),
  );
  const clients = client.getQueryData<Client[]>(queryKeys.clients.list(scope));
  const products = client.getQueryData<Product[]>(
    queryKeys.products.list(scope),
  );
  const reservations = client.getQueryData<Reservation[]>(
    queryKeys.reservations.list(scope),
  );
  if (!profile || !clients || !products || !reservations) return undefined;
  return {
    name: profile.name,
    owner: profile.owner,
    clients,
    products,
    reservations,
  };
}

export function writeStoreChanges(
  client: QueryClient,
  scope: QueryScope,
  from: Store,
  to: Store,
) {
  if (from.name !== to.name || from.owner !== to.owner)
    client.setQueryData<StoreProfile>(queryKeys.profile.detail(scope), {
      name: to.name,
      owner: to.owner,
    });
  if (from.clients !== to.clients)
    client.setQueryData(queryKeys.clients.list(scope), to.clients);
  if (from.products !== to.products)
    client.setQueryData(queryKeys.products.list(scope), to.products);
  if (from.reservations !== to.reservations)
    client.setQueryData(queryKeys.reservations.list(scope), to.reservations);
}
