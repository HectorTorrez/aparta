import { useQueryClient } from "@tanstack/react-query";
import { invalidateTargets, writeOptions } from "./invalidation";
import type { MutationKind } from "./keys";
import { useStoreScope } from "./useStoreScope";

export function useStoreWrite(kind: MutationKind) {
  const queryClient = useQueryClient();
  const { scope, forgetStore } = useStoreScope();
  return {
    ...writeOptions(kind, scope),
    onSettled: () => {
      forgetStore();
      void invalidateTargets(queryClient, kind, scope);
    },
  };
}
