import { indexProducts } from "@domain/products";
import {
  addProduct,
  deleteProduct as removeProduct,
  updateProductStock,
} from "@domain/store";
import type { Product } from "@domain/types";
import { queryKeys, type QueryScope } from "@queries/keys";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import {
  createProduct,
  deleteProduct,
  updateStock,
} from "@/server/store.functions";
import { useQueryScope } from "./scope";
import { useStoreMutation } from "./storeMutation";
import { loadStore, STORE_STALE_MS } from "./storeSource";

export const productsQuery = (scope: QueryScope) =>
  queryOptions({
    queryKey: queryKeys.products.list(scope),
    queryFn: async ({ client }) => (await loadStore(client)).products,
    staleTime: STORE_STALE_MS,
  });

export const useProducts = () =>
  useSuspenseQuery(productsQuery(useQueryScope())).data;

export function useProductIndex() {
  const products = useProducts();
  return useMemo(() => indexProducts(products), [products]);
}

export function useCreateProduct() {
  const send = useServerFn(createProduct);
  return useStoreMutation<Product>({
    kind: "product.create",
    send: (data) => send({ data }),
    apply: addProduct,
    failure: "No pudimos guardar el producto.",
  });
}

export function useUpdateStock() {
  const send = useServerFn(updateStock);
  return useStoreMutation<{ id: string; stock: number }>({
    kind: "product.updateStock",
    send: (data) => send({ data }),
    apply: (store, { id, stock }) => updateProductStock(store, id, stock),
    failure: "No pudimos actualizar la cantidad.",
  });
}

export function useDeleteProduct() {
  const send = useServerFn(deleteProduct);
  return useStoreMutation<string>({
    kind: "product.delete",
    send: (id) => send({ data: { id } }),
    apply: removeProduct,
    failure: "No pudimos eliminar el producto.",
  });
}
