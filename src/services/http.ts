const REQUEST_TIMEOUT_MS = 20_000;
const OFFLINE_MESSAGE =
  "No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.";

export type HttpError = Error & { status?: number };

export function httpError(message: string, status: number): HttpError {
  const error = new Error(message) as HttpError;
  error.status = status;
  return error;
}

function errorText(payload: unknown, fallback: string): string {
  if (typeof payload !== "object" || payload === null) return fallback;
  const { error, message } = payload as { error?: unknown; message?: unknown };
  if (typeof error === "string") return error;
  return typeof message === "string" ? message : fallback;
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit,
  fallback: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    }).catch(() => {
      throw new Error(OFFLINE_MESSAGE);
    });
    const payload: unknown = await response.json().catch(() => {
      if (controller.signal.aborted) throw new Error(OFFLINE_MESSAGE);
      return {};
    });
    if (!response.ok)
      throw httpError(errorText(payload, fallback), response.status);
    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}
