import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { indexProducts } from "../domain/products";
import type { Product, ProductIndex, Store } from "../domain/types";
import { errorFeedback } from "../services/feedback";
import {
  apiCreateProduct,
  apiDeleteProduct,
  apiUpdateProductStock,
} from "../services/storeApi";
import { useNotify } from "../state/ToastProvider";
import {
  applyProductCreate,
  applyProductDelete,
  applyProductStockUpdate,
} from "./cacheTransitions";
import { invalidateTargets } from "./invalidation";
import { queryKeys, type QueryScope } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { extractErrorMessage } from "./queryState";
import { useStoreScope } from "./useStoreScope";

export const EMPTY_PRODUCTS: Product[] = [];

export function productsQueryOptions(
  scope: QueryScope,
  loadStore: () => Promise<Store>,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: queryKeys.products.list(scope),
    queryFn: async (): Promise<Product[]> => {
      const store = await loadStore();
      return store.products;
    },
    enabled,
    staleTime: scope.fixture === "real" ? STALE_TIME_MS : Infinity,
  });
}

export function useProductsQuery() {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery(productsQueryOptions(scope, loadStore, enabled));
}

export function useProductQuery(productId: string | undefined) {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery({
    ...productsQueryOptions(scope, loadStore, enabled && Boolean(productId)),
    select: (products) =>
      productId ? products.find((item) => item.id === productId) : undefined,
  });
}

export function useProductIndex(): ProductIndex {
  const { data } = useProductsQuery();
  const products = data ?? EMPTY_PRODUCTS;
  return useMemo(() => indexProducts(products), [products]);
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (product: Product) => {
      if (isFixture) return product;
      return withFreshToken((token) => apiCreateProduct(token, product));
    },
    onMutate: async (product) => {
      const key = queryKeys.products.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.products.all(scope),
      });
      const previous = queryClient.getQueryData<Product[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Product[]>(key, (current) =>
          applyProductCreate(current, product),
        );
      }
      return { previous, key };
    },
    onError: (cause, _product, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos guardar el producto."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "product.create", scope);
    },
  });
}

export function useUpdateProductStockMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async ({
      productId,
      stock,
    }: {
      productId: string;
      stock: number;
    }) => {
      if (isFixture) return { stock };
      return withFreshToken((token) =>
        apiUpdateProductStock(token, productId, stock),
      );
    },
    onMutate: async ({ productId, stock }) => {
      const key = queryKeys.products.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.products.all(scope),
      });
      const previous = queryClient.getQueryData<Product[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Product[]>(key, (current) =>
          applyProductStockUpdate(current, productId, stock),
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
        extractErrorMessage(cause, "No pudimos actualizar el stock."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "product.updateStock", scope);
    },
  });
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (productId: string) => {
      if (isFixture) return { ok: true };
      return withFreshToken((token) => apiDeleteProduct(token, productId));
    },
    onMutate: async (productId) => {
      const key = queryKeys.products.list(scope);
      await queryClient.cancelQueries({
        queryKey: queryKeys.products.all(scope),
      });
      const previous = queryClient.getQueryData<Product[]>(key);
      if (previous !== undefined) {
        queryClient.setQueryData<Product[]>(key, (current) =>
          applyProductDelete(current, productId),
        );
      }
      return { previous, key };
    },
    onError: (cause, _productId, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos eliminar el producto."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "product.delete", scope);
    },
  });
}
