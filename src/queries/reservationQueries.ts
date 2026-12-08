import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  Client,
  Payment,
  Product,
  Reservation,
  Store,
} from "../domain/types";
import { errorFeedback } from "../services/feedback";
import {
  apiCancelReservation,
  apiCreateReservation,
  apiMarkDelivered,
  apiRecordPayment,
} from "../services/storeApi";
import { useNotify } from "../state/ToastProvider";
import { today } from "../utils/dates";
import {
  applyMarkDelivered,
  applyPaymentRecord,
  applyReservationCancel,
  applyReservationCreate,
} from "./cacheTransitions";
import { invalidateTargets } from "./invalidation";
import { queryKeys, type QueryScope } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { extractErrorMessage } from "./queryState";
import { useStoreScope } from "./useStoreScope";

export const EMPTY_RESERVATIONS: Reservation[] = [];

export function reservationsQueryOptions(
  scope: QueryScope,
  loadStore: () => Promise<Store>,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: queryKeys.reservations.list(scope),
    queryFn: async (): Promise<Reservation[]> => {
      const store = await loadStore();
      return store.reservations;
    },
    enabled,
    staleTime: scope.fixture === "real" ? STALE_TIME_MS : Infinity,
  });
}

export function useReservationsQuery() {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery(reservationsQueryOptions(scope, loadStore, enabled));
}

export function useReservationQuery(reservationId: string | undefined) {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery({
    ...reservationsQueryOptions(
      scope,
      loadStore,
      enabled && Boolean(reservationId),
    ),
    select: (reservations) =>
      reservationId
        ? reservations.find((item) => item.id === reservationId)
        : undefined,
  });
}

export function useCreateReservationMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (reservation: Reservation) => {
      if (isFixture) return reservation;
      return withFreshToken((token) =>
        apiCreateReservation(token, reservation),
      );
    },
    onMutate: async (reservation) => {
      const reservationsKey = queryKeys.reservations.list(scope);
      const productsKey = queryKeys.products.list(scope);
      const clientsKey = queryKeys.clients.list(scope);
      await Promise.all([
        queryClient.cancelQueries({
          queryKey: queryKeys.reservations.all(scope),
        }),
        queryClient.cancelQueries({
          queryKey: queryKeys.products.all(scope),
        }),
        queryClient.cancelQueries({
          queryKey: queryKeys.clients.all(scope),
        }),
      ]);
      const previousReservations =
        queryClient.getQueryData<Reservation[]>(reservationsKey);
      const previousProducts = queryClient.getQueryData<Product[]>(productsKey);
      const previousClients = queryClient.getQueryData<Client[]>(clientsKey);
      const next = applyReservationCreate(
        previousProducts,
        previousReservations,
        reservation,
        previousClients,
      );
      if (previousReservations !== undefined) {
        queryClient.setQueryData<Reservation[]>(
          reservationsKey,
          next.reservations,
        );
      }
      if (previousProducts !== undefined) {
        queryClient.setQueryData<Product[]>(productsKey, next.products);
      }
      if (previousClients !== undefined) {
        queryClient.setQueryData<Client[]>(clientsKey, next.clients);
      }
      return {
        previousReservations,
        previousProducts,
        previousClients,
        reservationsKey,
        productsKey,
        clientsKey,
      };
    },
    onError: (cause, _reservation, context) => {
      if (context) {
        queryClient.setQueryData(
          context.reservationsKey,
          context.previousReservations,
        );
        if (context.previousProducts !== undefined) {
          queryClient.setQueryData(
            context.productsKey,
            context.previousProducts,
          );
        }
        if (context.previousClients !== undefined) {
          queryClient.setQueryData(context.clientsKey, context.previousClients);
        }
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos crear el apartado."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "reservation.create", scope);
    },
  });
}

export function useCancelReservationMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (reservationId: string) => {
      if (isFixture) return { ok: true };
      return withFreshToken((token) =>
        apiCancelReservation(token, reservationId),
      );
    },
    onMutate: async (reservationId) => {
      const reservationsKey = queryKeys.reservations.list(scope);
      const productsKey = queryKeys.products.list(scope);
      await Promise.all([
        queryClient.cancelQueries({
          queryKey: queryKeys.reservations.all(scope),
        }),
        queryClient.cancelQueries({
          queryKey: queryKeys.products.all(scope),
        }),
      ]);
      const previousReservations =
        queryClient.getQueryData<Reservation[]>(reservationsKey);
      const previousProducts = queryClient.getQueryData<Product[]>(productsKey);
      const next = applyReservationCancel(
        previousProducts,
        previousReservations,
        reservationId,
      );
      if (previousReservations !== undefined) {
        queryClient.setQueryData<Reservation[]>(
          reservationsKey,
          next.reservations,
        );
      }
      if (previousProducts !== undefined) {
        queryClient.setQueryData<Product[]>(productsKey, next.products);
      }
      return {
        previousReservations,
        previousProducts,
        reservationsKey,
        productsKey,
      };
    },
    onError: (cause, _reservationId, context) => {
      if (context) {
        queryClient.setQueryData(
          context.reservationsKey,
          context.previousReservations,
        );
        if (context.previousProducts !== undefined) {
          queryClient.setQueryData(
            context.productsKey,
            context.previousProducts,
          );
        }
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos cancelar el apartado."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "reservation.cancel", scope);
    },
  });
}

export function useRecordPaymentMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({
      reservationId,
      payment,
    }: {
      reservationId: string;
      payment: Payment;
    }) => {
      if (isFixture) return payment;
      return withFreshToken((token) =>
        apiRecordPayment(token, reservationId, payment),
      );
    },
    onMutate: async ({ reservationId, payment }) => {
      const key = queryKeys.reservations.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.reservations.all(scope),
      });
      const previous = queryClient.getQueryData<Reservation[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Reservation[]>(key, (current) =>
          applyPaymentRecord(current, reservationId, payment),
        );
      }
      return { previous, key };
    },
    onError: (cause, _variables, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos registrar el abono."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "reservation.recordPayment", scope);
    },
  });
}

export function useMarkDeliveredMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({
      reservationId,
      date = today(),
    }: {
      reservationId: string;
      date?: string;
    }) => {
      if (isFixture) return { ok: true };
      return withFreshToken((token) =>
        apiMarkDelivered(token, reservationId, date),
      );
    },
    onMutate: async ({ reservationId, date = today() }) => {
      const key = queryKeys.reservations.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.reservations.all(scope),
      });
      const previous = queryClient.getQueryData<Reservation[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Reservation[]>(key, (current) =>
          applyMarkDelivered(current, reservationId, date),
        );
      }
      return { previous, key };
    },
    onError: (cause, _variables, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos marcar la entrega."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "reservation.markDelivered", scope);
    },
  });
}
