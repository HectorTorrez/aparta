import { useQuery } from "@tanstack/react-query";
import { fetchBillingStatus } from "../services/storeApi";
import { queryKeys } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { useStoreScope } from "./useStoreScope";

export function useBillingStatusQuery() {
  const { scope, enabled, withFreshToken } = useStoreScope();
  return useQuery({
    queryKey: queryKeys.billing.status(scope),
    queryFn: () => withFreshToken(fetchBillingStatus),
    enabled,
    staleTime: STALE_TIME_MS,
  });
}
