import { QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthSession } from "../domain/auth";
import type { Store } from "../domain/types";
import { refreshAuthSession } from "../services/authApi";
import { fetchStore } from "../services/storeApi";
import {
  useAuthActions,
  useAuthSession,
} from "../state/AuthProvider";
import { queryKeys } from "./keys";
import { createAppQueryClient, setupAppFocusManager } from "./queryClient";
import { extractHttpStatus } from "./queryState";
import { createCoalescedLoader } from "./storeLoader";

export type AuthedRunner = <T>(
  run: (token: string) => Promise<T>,
) => Promise<T>;

type QueryRuntime = {
  withFreshToken: AuthedRunner;
  fetchRemoteStore: () => Promise<Store>;
  forgetRemoteStore: () => void;
};

const QueryRuntimeContext = createContext<QueryRuntime | null>(null);

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createAppQueryClient);
  const session = useAuthSession();
  const authActions = useAuthActions();
  const sessionRef = useRef(session);
  const previousUserIdRef = useRef<string | null>(session?.user.id ?? null);
  const inflightRefreshRef = useRef<Promise<AuthSession> | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    return setupAppFocusManager();
  }, []);

  const currentUserId = session?.user.id ?? null;

  useEffect(() => {
    const previous = previousUserIdRef.current;
    previousUserIdRef.current = currentUserId;
    if (previous !== null && previous !== currentUserId) {
      queryClient.removeQueries({ queryKey: queryKeys.all });
    }
  }, [currentUserId, queryClient]);

  const refreshOnce = useCallback(
    async (refreshToken: string): Promise<AuthSession> => {
      if (inflightRefreshRef.current) return inflightRefreshRef.current;
      const promise = refreshAuthSession(refreshToken)
        .then(async (refreshed) => {
          await authActions.setSession(refreshed);
          return refreshed;
        })
        .catch(async (error) => {
          await authActions.signOut();
          throw error;
        })
        .finally(() => {
          inflightRefreshRef.current = null;
        });
      inflightRefreshRef.current = promise;
      return promise;
    },
    [authActions],
  );

  const withFreshToken = useCallback<AuthedRunner>(
    async (run) => {
      const current = sessionRef.current;
      if (!current) throw new Error("Debes iniciar sesión.");
      try {
        return await run(current.accessToken);
      } catch (cause) {
        if (extractHttpStatus(cause) === 401 && current.refreshToken) {
          const refreshed = await refreshOnce(current.refreshToken);
          return run(refreshed.accessToken);
        }
        throw cause;
      }
    },
    [refreshOnce],
  );

  const coalescedStoreFetch = useMemo(
    () =>
      createCoalescedLoader<string, Store>(() =>
        withFreshToken((token) => fetchStore(token)),
      ),
    [withFreshToken],
  );

  const fetchRemoteStore = useCallback(
    () => coalescedStoreFetch(sessionRef.current?.user.id ?? "anonymous"),
    [coalescedStoreFetch],
  );

  const forgetRemoteStore = useCallback(
    () =>
      coalescedStoreFetch.forget(sessionRef.current?.user.id ?? "anonymous"),
    [coalescedStoreFetch],
  );

  const runtime = useMemo<QueryRuntime>(
    () => ({ withFreshToken, fetchRemoteStore, forgetRemoteStore }),
    [withFreshToken, fetchRemoteStore, forgetRemoteStore],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <QueryRuntimeContext.Provider value={runtime}>
        {children}
      </QueryRuntimeContext.Provider>
    </QueryClientProvider>
  );
}

export function useQueryRuntime(): QueryRuntime {
  const runtime = useContext(QueryRuntimeContext);
  if (!runtime) throw new Error("useQueryRuntime requires QueryProvider");
  return runtime;
}
