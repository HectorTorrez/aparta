import { useCallback, useMemo } from "react";
import { fixtureStore } from "../domain/fixtures";
import type { Store } from "../domain/types";
import { useAuthReady, useAuthSession } from "../state/AuthProvider";
import { useFixture } from "../state/fixtureMode";
import { today } from "../utils/dates";
import { useQueryRuntime } from "./QueryProvider";
import type { QueryScope } from "./keys";

export function useStoreScope() {
  const session = useAuthSession();
  const authReady = useAuthReady();
  const fixture = useFixture();
  const { withFreshToken, fetchRemoteStore } = useQueryRuntime();

  const userId = session?.user.id ?? null;
  const scope = useMemo<QueryScope>(
    () => ({ userId, fixture }),
    [userId, fixture],
  );
  const enabled = authReady && (fixture !== "real" || userId !== null);
  const isFixture = fixture !== "real";

  const loadStore = useCallback(async (): Promise<Store> => {
    const fixed = fixtureStore(fixture, today());
    if (fixed) return fixed;
    return fetchRemoteStore();
  }, [fixture, fetchRemoteStore]);

  return {
    scope,
    enabled,
    isFixture,
    withFreshToken,
    loadStore,
  };
}
