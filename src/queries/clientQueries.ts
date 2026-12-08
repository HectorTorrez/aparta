import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { clientKey } from "../domain/clients";
import type { Client, Reservation, Store } from "../domain/types";
import { errorFeedback } from "../services/feedback";
import { apiCreateClient, apiUpdateClient } from "../services/storeApi";
import { useNotify } from "../state/ToastProvider";
import { applyClientCreate, applyClientUpdate } from "./cacheTransitions";
import { invalidateTargets } from "./invalidation";
import { queryKeys, type QueryScope } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { extractErrorMessage } from "./queryState";
import { useStoreScope } from "./useStoreScope";

export const EMPTY_CLIENTS: Client[] = [];

export function clientsQueryOptions(
  scope: QueryScope,
  loadStore: () => Promise<Store>,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: queryKeys.clients.list(scope),
    queryFn: async (): Promise<Client[]> => {
      const store = await loadStore();
      return store.clients;
    },
    enabled,
    staleTime: scope.fixture === "real" ? STALE_TIME_MS : Infinity,
  });
}

export function useClientsQuery() {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery(clientsQueryOptions(scope, loadStore, enabled));
}

export function useClientQuery(keyOrId: string | undefined) {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery({
    ...clientsQueryOptions(scope, loadStore, enabled && Boolean(keyOrId)),
    select: (clients) =>
      keyOrId
        ? clients.find(
            (item) => item.id === keyOrId || clientKey(item) === keyOrId,
          )
        : undefined,
  });
}

export function useCreateClientMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (client: Client) => {
      if (isFixture) return client;
      return withFreshToken((token) => apiCreateClient(token, client));
    },
    onMutate: async (client) => {
      const key = queryKeys.clients.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.clients.all(scope),
      });
      const previous = queryClient.getQueryData<Client[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Client[]>(key, (current) =>
          applyClientCreate(current, client),
        );
      }
      return { previous, key };
    },
    onError: (cause, _client, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos guardar el cliente."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "client.create", scope);
    },
  });
}

export type UpdateClientVariables = {
  id: string;
  previousKey: string;
  previousClient?: string;
  name: string;
  phone: string;
  createdAt?: string;
};

export function useUpdateClientMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (variables: UpdateClientVariables) => {
      if (isFixture) {
        return {
          id: variables.id,
          name: variables.name,
          phone: variables.phone,
          createdAt: variables.createdAt ?? "",
        };
      }
      return withFreshToken((token) =>
        apiUpdateClient(token, variables.id, {
          name: variables.name,
          phone: variables.phone,
          ...(variables.previousClient
            ? { previousClient: variables.previousClient }
            : {}),
        }),
      );
    },
    onMutate: async (variables) => {
      const clientsKey = queryKeys.clients.list(scope);
      const reservationsKey = queryKeys.reservations.list(scope);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.clients.all(scope) }),
        queryClient.cancelQueries({
          queryKey: queryKeys.reservations.all(scope),
        }),
      ]);
      const previousClients = queryClient.getQueryData<Client[]>(clientsKey);
      const previousReservations =
        queryClient.getQueryData<Reservation[]>(reservationsKey);
      const next = applyClientUpdate(previousClients, previousReservations, {
        id: variables.id,
        previousKey: variables.previousKey,
        name: variables.name,
        phone: variables.phone,
        createdAt: variables.createdAt,
      });
      if (previousClients !== undefined) {
        queryClient.setQueryData<Client[]>(clientsKey, next.clients);
      }
      if (previousReservations !== undefined) {
        queryClient.setQueryData<Reservation[]>(
          reservationsKey,
          next.reservations,
        );
      }
      return {
        previousClients,
        previousReservations,
        clientsKey,
        reservationsKey,
      };
    },
    onError: (cause, _variables, context) => {
      if (context) {
        queryClient.setQueryData(context.clientsKey, context.previousClients);
        if (context.previousReservations !== undefined) {
          queryClient.setQueryData(
            context.reservationsKey,
            context.previousReservations,
          );
        }
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos actualizar el cliente."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "client.update", scope);
    },
  });
}
