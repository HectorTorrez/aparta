import {
  addReservation,
  cancelReservation as removeReservation,
  markDelivered as applyDelivery,
  recordPayment as applyPayment,
} from "@domain/store";
import type { Payment, Reservation } from "@domain/types";
import { queryKeys, type QueryScope } from "@queries/keys";
import {
  queryOptions,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  cancelReservation,
  createPublicLink,
  createReservation,
  markDelivered,
  recordPayment,
} from "@/server/store.functions";
import { useQueryScope } from "./scope";
import { useStoreMutation } from "./storeMutation";
import { loadStore, STORE_STALE_MS } from "./storeSource";

export const reservationsQuery = (scope: QueryScope) =>
  queryOptions({
    queryKey: queryKeys.reservations.list(scope),
    queryFn: async ({ client }) => (await loadStore(client)).reservations,
    staleTime: STORE_STALE_MS,
  });

const publicLinkQuery = (scope: QueryScope, id: string) =>
  queryOptions({
    queryKey: queryKeys.publicLinks.detail(scope, id),
    queryFn: () => createPublicLink({ data: { id } }),
    staleTime: Infinity,
  });

export const useReservations = () =>
  useSuspenseQuery(reservationsQuery(useQueryScope())).data;

export const usePublicLink = (id: string) =>
  useQuery(publicLinkQuery(useQueryScope(), id));

export function useCreateReservation() {
  const send = useServerFn(createReservation);
  return useStoreMutation<Reservation>({
    kind: "reservation.create",
    send: (data) => send({ data }),
    apply: addReservation,
    failure: "No pudimos crear el apartado.",
  });
}

export function useCancelReservation() {
  const send = useServerFn(cancelReservation);
  return useStoreMutation<string>({
    kind: "reservation.cancel",
    send: (id) => send({ data: { id } }),
    apply: removeReservation,
    failure: "No pudimos cancelar el apartado.",
  });
}

export function useRecordPayment() {
  const send = useServerFn(recordPayment);
  return useStoreMutation<{ id: string; payment: Payment }>({
    kind: "reservation.recordPayment",
    send: (data) => send({ data }),
    apply: (store, { id, payment }) => applyPayment(store, id, payment),
    failure: "No pudimos registrar el abono.",
  });
}

export function useMarkDelivered() {
  const send = useServerFn(markDelivered);
  return useStoreMutation<{ id: string; date: string }>({
    kind: "reservation.markDelivered",
    send: (data) => send({ data }),
    apply: (store, { id, date }) => applyDelivery(store, id, date),
    failure: "No pudimos marcar la entrega.",
  });
}
