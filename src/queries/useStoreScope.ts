import { useMemo } from "react";
import { useAuthReady, useAuthSession } from "../state/AuthProvider";
import { useQueryRuntime } from "./QueryProvider";
import type { QueryScope } from "./keys";

export function useStoreScope() {
  const session = useAuthSession();
  const authReady = useAuthReady();
  const { withFreshToken, fetchRemoteStore, forgetRemoteStore } =
    useQueryRuntime();

  const userId = session?.user.id ?? null;
  const scope = useMemo<QueryScope>(() => ({ userId }), [userId]);

  return {
    scope,
    enabled: authReady && userId !== null,
    withFreshToken,
    loadStore: fetchRemoteStore,
    forgetStore: forgetRemoteStore,
  };
}
