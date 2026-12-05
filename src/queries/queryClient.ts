import { QueryClient, focusManager } from "@tanstack/react-query";
import { AppState, Platform, type AppStateStatus } from "react-native";
import { shouldRetryQuery } from "./queryState";

export const STALE_TIME_MS = 30_000;
export const GC_TIME_MS = 5 * 60_000;

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        gcTime: GC_TIME_MS,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function setupAppFocusManager(): () => void {
  if (Platform.OS === "web") return () => {};
  const subscription = AppState.addEventListener(
    "change",
    (status: AppStateStatus) => {
      focusManager.setFocused(status === "active");
    },
  );
  return () => {
    subscription.remove();
  };
}
