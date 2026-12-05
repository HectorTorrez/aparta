import type { QueryClient } from "@tanstack/react-query";
import {
  invalidationKeysFor,
  type MutationKind,
  type QueryScope,
} from "./keys";

export function invalidateTargets(
  queryClient: QueryClient,
  kind: MutationKind,
  scope: QueryScope,
): Promise<void[]> {
  const keys = invalidationKeysFor(kind, scope);
  return Promise.all(
    keys.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey, refetchType: "active" }),
    ),
  );
}
