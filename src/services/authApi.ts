import * as AppleAuthentication from "expo-apple-authentication";
import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import { NativeModules, Platform } from "react-native";
import {
  normalizeEmail,
  type AuthSession,
  type LoginInput,
  type RegisterInput,
} from "../domain/auth";

const DEFAULT_API_PORT = "8080";

function extractHost(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^[a-zA-Z+.-]+:\/\//, "");
  const host = cleaned.split(/[/:?]/)[0]?.trim();
  if (!host) return null;
  if (__DEV__) {
    if (host === "localhost" || host === "127.0.0.1") return null;
  }
  return host;
}

function resolveMetroHost(): string | null {
  const candidates = [
    Constants.expoConfig?.hostUri,
    (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
      ?.debuggerHost,
    Constants.linkingUri,
    (NativeModules as { SourceCode?: { scriptURL?: string } }).SourceCode
      ?.scriptURL,
  ];
  for (const candidate of candidates) {
    const host = extractHost(candidate);
    if (host) return host;
  }
  return null;
}

export const apiBaseUrl = () => {
  const configured = (process.env.EXPO_PUBLIC_API_URL ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (__DEV__) {
    const devBase = configured || `http://localhost:${DEFAULT_API_PORT}`;
    if (
      Platform.OS !== "web" &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(devBase)
    ) {
      const metroHost = resolveMetroHost();
      if (metroHost) {
        return devBase.replace(/localhost|127\.0\.0\.1/i, metroHost);
      }
    }
    return devBase;
  }
  if (!configured) {
    throw new Error("El servidor de producción no está configurado.");
  }
  let parsed: URL;
  try {
    parsed = new URL(configured);
  } catch {
    throw new Error("La dirección del servidor de producción no es válida.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("El servidor de producción debe usar HTTPS.");
  }
  return configured;
};

export function authHeaders(accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
}

async function requestJson<T>(
  path: string,
  options: { method: string; body?: unknown; token?: string },
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method: options.method,
      headers: options.token
        ? authHeaders(options.token)
        : { "Content-Type": "application/json" },
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor. Verifica que el backend esté corriendo.",
    );
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message =
      typeof payload?.error === "string"
        ? payload.error
        : typeof payload?.message === "string"
          ? payload.message
          : "No pudimos completar la solicitud. Intenta de nuevo.";
    throw new Error(message);
  }
  return (await response.json().catch(() => ({}))) as T;
}

export function loginWithEmail(input: LoginInput): Promise<AuthSession> {
  return requestJson<AuthSession>("/auth/login", {
    method: "POST",
    body: {
      email: normalizeEmail(input.email),
      password: input.password,
    },
  });
}

export function registerWithEmail(input: RegisterInput): Promise<AuthSession> {
  return requestJson<AuthSession>("/auth/register", {
    method: "POST",
    body: {
      owner: input.owner.trim(),
      storeName: input.storeName.trim(),
      email: normalizeEmail(input.email),
      password: input.password,
    },
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await requestJson<{ ok: boolean }>("/auth/forgot-password", {
    method: "POST",
    body: { email: normalizeEmail(email) },
  });
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<void> {
  await requestJson<{ ok: boolean }>("/auth/reset-password", {
    method: "POST",
    body: { token: token.trim(), newPassword },
  });
}

async function generateAppleNonce(): Promise<{ raw: string; hashed: string }> {
  const bytes = await Crypto.getRandomBytesAsync(32);
  const raw = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const hashed = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    raw,
  );
  return { raw, hashed };
}

export async function loginWithSocial(
  provider: "google" | "apple",
): Promise<AuthSession | null> {
  if (provider !== "apple") {
    throw new Error("Este proveedor no está habilitado por el momento.");
  }
  if (Platform.OS !== "ios") {
    throw new Error("Iniciar sesión con Apple está disponible solo en iOS.");
  }
  const available = await AppleAuthentication.isAvailableAsync();
  if (!available) {
    throw new Error("Sign in with Apple no está disponible en este dispositivo.");
  }
  try {
    const nonce = await generateAppleNonce();
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: nonce.hashed,
    });
    if (!credential.identityToken) {
      throw new Error("Apple no devolvió un token de identidad válido.");
    }
    const fullName = [
      credential.fullName?.givenName,
      credential.fullName?.familyName,
    ]
      .filter(Boolean)
      .join(" ");
    return requestJson<AuthSession>("/auth/apple", {
      method: "POST",
      body: {
        identityToken: credential.identityToken,
        authorizationCode: credential.authorizationCode ?? "",
        nonce: nonce.raw,
        email: credential.email || "",
        fullName,
      },
    });
  } catch (cause) {
    if (
      typeof cause === "object" &&
      cause !== null &&
      "code" in cause &&
      cause.code === "ERR_REQUEST_CANCELED"
    ) {
      return null;
    }
    throw cause;
  }
}

export function refreshAuthSession(refreshToken: string): Promise<AuthSession> {
  return requestJson<AuthSession>("/auth/refresh", {
    method: "POST",
    body: { refreshToken },
  });
}

export async function logoutAuthSession(
  accessToken: string,
  refreshToken?: string,
): Promise<void> {
  try {
    await requestJson<{ ok: boolean }>("/auth/logout", {
      method: "POST",
      token: accessToken,
      body: refreshToken ? { refreshToken } : {},
    });
  } catch {}
}

export async function deleteAccount(accessToken: string): Promise<void> {
  await requestJson<{ ok: boolean }>("/auth/account", {
    method: "DELETE",
    token: accessToken,
  });
}
