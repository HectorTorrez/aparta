export type QuerySnapshot = {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  isStale: boolean;
  dataUpdatedAt: number;
  error: unknown;
};

export type QueryViewState = "loading" | "error" | "empty" | "ready";

export type SyncBannerState =
  | { kind: "none" }
  | { kind: "background-refetch" }
  | { kind: "stale-error"; message: string }
  | { kind: "stale-data"; dataUpdatedAt: number };

export type ClassifiedQueryState = {
  view: QueryViewState;
  banner: SyncBannerState;
  errorMessage: string | null;
};

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422]);
const MAX_RETRIES = 2;

export function extractErrorMessage(
  error: unknown,
  fallback = "No pudimos cargar tus datos.",
): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export function extractHttpStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("status" in error)) {
    return undefined;
  }
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  const status = extractHttpStatus(error);
  if (status !== undefined && NON_RETRYABLE_STATUSES.has(status)) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

export function combineQueryStates(
  queries: readonly QuerySnapshot[],
): QuerySnapshot {
  if (queries.length === 0) {
    return {
      isPending: false,
      isError: false,
      isFetching: false,
      isStale: false,
      dataUpdatedAt: 0,
      error: null,
    };
  }
  let isPending = false;
  let isError = false;
  let isFetching = false;
  let isStale = false;
  let dataUpdatedAt = 0;
  let firstError: unknown = null;

  for (const query of queries) {
    if (query.isPending) isPending = true;
    if (query.isError) {
      isError = true;
      if (firstError === null) firstError = query.error;
    }
    if (query.isFetching) isFetching = true;
    if (query.isStale) isStale = true;
    if (
      query.dataUpdatedAt > 0 &&
      (dataUpdatedAt === 0 || query.dataUpdatedAt < dataUpdatedAt)
    ) {
      dataUpdatedAt = query.dataUpdatedAt;
    }
  }

  return {
    isPending,
    isError,
    isFetching,
    isStale,
    dataUpdatedAt,
    error: firstError,
  };
}

export function classifyQueryState(
  query: QuerySnapshot,
  options: {
    hasData: boolean;
    isEmpty: boolean;
    fallbackError?: string;
    ignoreStale?: boolean;
  },
): ClassifiedQueryState {
  const errorMessage = query.isError
    ? extractErrorMessage(query.error, options.fallbackError)
    : null;

  if (query.isPending && !options.hasData) {
    return {
      view: "loading",
      banner: { kind: "none" },
      errorMessage: null,
    };
  }

  if (query.isError && !options.hasData) {
    return {
      view: "error",
      banner: { kind: "none" },
      errorMessage,
    };
  }

  const banner: SyncBannerState = query.isFetching
    ? { kind: "background-refetch" }
    : query.isError && errorMessage
      ? { kind: "stale-error", message: errorMessage }
      : !options.ignoreStale && query.isStale && query.dataUpdatedAt > 0
        ? { kind: "stale-data", dataUpdatedAt: query.dataUpdatedAt }
        : { kind: "none" };

  return {
    view: options.isEmpty ? "empty" : "ready",
    banner,
    errorMessage,
  };
}
