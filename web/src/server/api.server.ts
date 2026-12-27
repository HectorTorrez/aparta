import { redirect } from "@tanstack/react-router";
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import type { AuthSession } from "@domain/auth";
import { getWebSession } from "./session.server";
import { forwardedFor } from "./securityHeaders";
import { createSingleFlight } from "./singleFlight";

const REFRESH_MARGIN_MS = 30_000;
const ROTATED_TOKEN_KEEP_MS = 30_000;
const REQUEST_TIMEOUT_MS = 20_000;
const SESSION_ENDED = new Set([400, 401]);

const refreshOnce = createSingleFlight<AuthSession>(ROTATED_TOKEN_KEEP_MS);

class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  file?: Blob;
  token?: string;
};

function apiUrl(): string {
  const configured = process.env.API_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (process.env.NODE_ENV === "production")
    throw new Error("Define API_URL con la dirección del API.");
  return "http://localhost:8080";
}

function requestHeaders({ body, file, token }: ApiOptions): Headers {
  const headers = new Headers({ Accept: "application/json" });
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (file) headers.set("Content-Type", file.type || "image/jpeg");
  else if (body !== undefined) headers.set("Content-Type", "application/json");
  const clientIp = forwardedFor(
    getRequestHeader("x-forwarded-for"),
    getRequestIP(),
  );
  if (clientIp) headers.set("X-Forwarded-For", clientIp);
  return headers;
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const url = `${apiUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: requestHeaders(options),
      body:
        options.file ??
        (options.body === undefined ? undefined : JSON.stringify(options.body)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(
      "No pudimos conectar con el servidor. Intenta de nuevo.",
      503,
    );
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      typeof payload?.error === "string"
        ? payload.error
        : "No pudimos completar la solicitud. Intenta de nuevo.",
      response.status,
    );
  return payload as T;
}

async function endSession(): Promise<never> {
  const session = getWebSession();
  session.clear();
  throw redirect({ to: "/login" });
}

async function freshAccessToken(force = false): Promise<string> {
  const session = getWebSession();
  const { accessToken, refreshToken, expiresAt = 0 } = session.data;
  if (!accessToken) return endSession();
  if (!force && expiresAt - REFRESH_MARGIN_MS > Date.now()) return accessToken;
  if (!refreshToken) return endSession();
  try {
    const renewed = await refreshOnce(refreshToken, () =>
      apiRequest<AuthSession>("/auth/refresh", {
        method: "POST",
        body: { refreshToken },
      }),
    );
    session.update(renewed);
    return renewed.accessToken;
  } catch (cause) {
    if (cause instanceof ApiError && SESSION_ENDED.has(cause.status)) return endSession();
    throw cause;
  }
}

export async function authedRequest<T>(
  path: string,
  options: Omit<ApiOptions, "token"> = {},
): Promise<T> {
  const token = await freshAccessToken();
  try {
    return await apiRequest<T>(path, { ...options, token });
  } catch (cause) {
    if (!(cause instanceof ApiError) || cause.status !== 401) throw cause;
  }
  const renewed = await freshAccessToken(true);
  return apiRequest<T>(path, { ...options, token: renewed });
}
