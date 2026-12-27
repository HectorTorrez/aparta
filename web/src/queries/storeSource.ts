import type { Store } from "@domain/types";
import { createCoalescedLoader, type CoalescedLoader } from "@queries/storeLoader";
import type { QueryClient } from "@tanstack/react-query";
import { getStore } from "@/server/store.functions";

export const STORE_STALE_MS = 30_000;

const loaders = new WeakMap<QueryClient, CoalescedLoader<"store", Store>>();

function loaderFor(client: QueryClient) {
  const existing = loaders.get(client);
  if (existing) return existing;
  const loader = createCoalescedLoader<"store", Store>(() => getStore());
  loaders.set(client, loader);
  return loader;
}

export const loadStore = (client: QueryClient) => loaderFor(client)("store");

export const forgetStore = (client: QueryClient) =>
  loaderFor(client).forget("store");
