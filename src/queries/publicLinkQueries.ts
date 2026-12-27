import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { apiCreatePublicLink } from "../services/storeApi";
import { queryKeys } from "./keys";
import { useStoreScope } from "./useStoreScope";

export function usePublicLinkLoader() {
  const queryClient = useQueryClient();
  const { scope, withFreshToken } = useStoreScope();
  return useCallback(
    async (reservationId: string): Promise<string | null> => {
      try {
        const link = await queryClient.fetchQuery({
          queryKey: queryKeys.publicLinks.detail(scope, reservationId),
          queryFn: () =>
            withFreshToken((token) =>
              apiCreatePublicLink(token, reservationId),
            ),
          staleTime: Infinity,
          networkMode: "always",
        });
        return link.url;
      } catch {
        return null;
      }
    },
    [queryClient, scope, withFreshToken],
  );
}
