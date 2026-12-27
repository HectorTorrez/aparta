import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StoreBrand } from "../domain/brand";
import { errorFeedback } from "../services/feedback";
import { apiSaveBrand, fetchBrand } from "../services/storeApi";
import { useNotify } from "../state/ToastProvider";
import { queryKeys } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { extractErrorMessage } from "./queryState";
import { useStoreScope } from "./useStoreScope";
import { useStoreWrite } from "./useStoreWrite";

export function useBrandQuery() {
  const { scope, enabled, withFreshToken } = useStoreScope();
  return useQuery({
    queryKey: queryKeys.brand.detail(scope),
    queryFn: () => withFreshToken(fetchBrand),
    enabled,
    staleTime: STALE_TIME_MS,
  });
}

export function useSaveBrandMutation() {
  const queryClient = useQueryClient();
  const { scope, withFreshToken } = useStoreScope();
  const notify = useNotify();
  const write = useStoreWrite("brand.update");

  return useMutation({
    ...write,
    mutationFn: (brand: StoreBrand) =>
      withFreshToken((token) => apiSaveBrand(token, brand)),
    onMutate: async (brand) => {
      const key = queryKeys.brand.detail(scope);
      await queryClient.cancelQueries({ queryKey: queryKeys.brand.all(scope) });
      const previous = queryClient.getQueryData<StoreBrand>(key);
      queryClient.setQueryData<StoreBrand>(key, brand);
      return { previous, key };
    },
    onError: (cause, _brand, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos guardar tu marca."),
        "error",
      );
    },
  });
}
