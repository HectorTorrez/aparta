import { addClient, updateClient as applyClient } from "@domain/store";
import type { Client } from "@domain/types";
import { queryKeys, type QueryScope } from "@queries/keys";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createClient, updateClient } from "@/server/store.functions";
import { useQueryScope } from "./scope";
import { useStoreMutation } from "./storeMutation";
import { loadStore, STORE_STALE_MS } from "./storeSource";

export const clientsQuery = (scope: QueryScope) =>
  queryOptions({
    queryKey: queryKeys.clients.list(scope),
    queryFn: async ({ client }) => (await loadStore(client)).clients,
    staleTime: STORE_STALE_MS,
  });

export const useClients = () =>
  useSuspenseQuery(clientsQuery(useQueryScope())).data;

export function useCreateClient() {
  const send = useServerFn(createClient);
  return useStoreMutation<Client>({
    kind: "client.create",
    send: (data) => send({ data }),
    apply: addClient,
    failure: "No pudimos guardar el cliente.",
  });
}

export type ClientChange = {
  id: string;
  previousKey: string;
  previousClient?: string;
  name: string;
  phone: string;
  createdAt: string;
};

export function useUpdateClient() {
  const send = useServerFn(updateClient);
  return useStoreMutation<ClientChange>({
    kind: "client.update",
    send: ({ id, name, phone, previousClient }) =>
      send({ data: { id, name, phone, previousClient } }),
    apply: applyClient,
    failure: "No pudimos actualizar el cliente.",
  });
}
