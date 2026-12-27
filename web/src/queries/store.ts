import {
  addClient,
  addProduct,
  addReservation,
  cancelReservation as removeReservation,
  deleteProduct as removeProduct,
  markDelivered as applyDelivery,
  recordPayment as applyPayment,
  updateClient as applyClient,
  updateProductStock,
  updateProfile,
} from "@domain/store";
import { indexProducts } from "@domain/products";
import type { Client, Payment, Product, Reservation, Store } from "@domain/types";
import type { ProfileInput } from "@domain/validation";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import {
  cancelReservation,
  createClient,
  createProduct,
  createReservation,
  deleteProduct,
  getStore,
  markDelivered,
  recordPayment,
  saveProfile,
  updateClient,
  updateStock,
} from "@/server/store.functions";

const STALE_MS = 30_000;

export const storeQuery = queryOptions({
  queryKey: ["store"],
  queryFn: () => getStore(),
  staleTime: STALE_MS,
});

export const useStoreData = () => useSuspenseQuery(storeQuery).data;

export function useProductIndex() {
  const { products } = useStoreData();
  return useMemo(() => indexProducts(products), [products]);
}

function useStoreMutation<TInput>({
  send,
  apply,
  failure,
}: {
  send: (input: TInput) => Promise<unknown>;
  apply: (store: Store, input: TInput) => Store;
  failure: string;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: storeQuery.queryKey,
    scope: { id: "store" },
    mutationFn: send,
    onMutate: async (input: TInput) => {
      await queryClient.cancelQueries(storeQuery);
      const previous = queryClient.getQueryData(storeQuery.queryKey);
      queryClient.setQueryData(
        storeQuery.queryKey,
        (store) => store && apply(store, input),
      );
      return { previous };
    },
    onError: (cause, _input, context) => {
      queryClient.setQueryData(storeQuery.queryKey, context?.previous);
      notify(errorMessage(cause, failure), "error");
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: storeQuery.queryKey }) === 1)
        return queryClient.invalidateQueries(storeQuery);
    },
  });
}

export function useSaveProfile() {
  const send = useServerFn(saveProfile);
  return useStoreMutation<ProfileInput>({
    send: (data) => send({ data }),
    apply: updateProfile,
    failure: "No pudimos actualizar tu perfil.",
  });
}

export function useCreateClient() {
  const send = useServerFn(createClient);
  return useStoreMutation<Client>({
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
    send: ({ id, name, phone, previousClient }) =>
      send({ data: { id, name, phone, previousClient } }),
    apply: applyClient,
    failure: "No pudimos actualizar el cliente.",
  });
}

export function useCreateProduct() {
  const send = useServerFn(createProduct);
  return useStoreMutation<Product>({
    send: (data) => send({ data }),
    apply: addProduct,
    failure: "No pudimos guardar el producto.",
  });
}

export function useUpdateStock() {
  const send = useServerFn(updateStock);
  return useStoreMutation<{ id: string; stock: number }>({
    send: (data) => send({ data }),
    apply: (store, { id, stock }) => updateProductStock(store, id, stock),
    failure: "No pudimos actualizar la cantidad.",
  });
}

export function useDeleteProduct() {
  const send = useServerFn(deleteProduct);
  return useStoreMutation<string>({
    send: (id) => send({ data: { id } }),
    apply: removeProduct,
    failure: "No pudimos eliminar el producto.",
  });
}

export function useCreateReservation() {
  const send = useServerFn(createReservation);
  return useStoreMutation<Reservation>({
    send: (data) => send({ data }),
    apply: addReservation,
    failure: "No pudimos crear el apartado.",
  });
}

export function useCancelReservation() {
  const send = useServerFn(cancelReservation);
  return useStoreMutation<string>({
    send: (id) => send({ data: { id } }),
    apply: removeReservation,
    failure: "No pudimos cancelar el apartado.",
  });
}

export function useRecordPayment() {
  const send = useServerFn(recordPayment);
  return useStoreMutation<{ id: string; payment: Payment }>({
    send: (data) => send({ data }),
    apply: (store, { id, payment }) => applyPayment(store, id, payment),
    failure: "No pudimos registrar el abono.",
  });
}

export function useMarkDelivered() {
  const send = useServerFn(markDelivered);
  return useStoreMutation<{ id: string; date: string }>({
    send: (data) => send({ data }),
    apply: (store, { id, date }) => applyDelivery(store, id, date),
    failure: "No pudimos marcar la entrega.",
  });
}
