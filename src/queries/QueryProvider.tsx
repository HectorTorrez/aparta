import { QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  isSessionExpired,
  isSessionRejected,
  type AuthSession,
} from "../domain/auth";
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

  useLayoutEffect(() => {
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
        .then(
          async (refreshed) => {
            if (sessionRef.current?.refreshToken !== refreshToken)
              throw new Error("Debes iniciar sesión.");
            sessionRef.current = refreshed;
            await authActions.setSession(refreshed);
            return refreshed;
          },
          async (cause) => {
            if (
              isSessionRejected(extractHttpStatus(cause)) &&
              sessionRef.current?.refreshToken === refreshToken
            )
              await authActions.endRejectedSession();
            throw cause;
          },
        )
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
      let current = sessionRef.current;
      if (!current) throw new Error("Debes iniciar sesión.");
      if (isSessionExpired(current) && current.refreshToken)
        current = await refreshOnce(current.refreshToken);
      try {
        return await run(current.accessToken);
      } catch (cause) {
        if (extractHttpStatus(cause) === 401 && current.refreshToken) {
          const latest = sessionRef.current;
          const renewed =
            latest && latest.accessToken !== current.accessToken
              ? latest
              : await refreshOnce(current.refreshToken);
          return run(renewed.accessToken);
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
