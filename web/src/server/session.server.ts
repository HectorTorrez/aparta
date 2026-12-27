import {
  deleteCookie,
  getCookie,
  getRequest,
  setCookie,
} from "@tanstack/react-start/server";
import type { AuthSession } from "@domain/auth";
import { seal, unseal } from "./seal";

const DEV_SECRET = "aparta-web-dev-session-secret-change-me";
const COOKIE_NAME = "aparta_session";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

type WebSession = {
  readonly data: Partial<AuthSession>;
  update: (data: AuthSession) => void;
  clear: () => void;
};

const requestSessions = new WeakMap<Request, WebSession>();

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret.length >= MIN_SECRET_LENGTH) return secret;
  if (process.env.NODE_ENV === "production")
    throw new Error("Define SESSION_SECRET con al menos 32 caracteres.");
  return DEV_SECRET;
}

function openSession(): WebSession {
  const secret = sessionSecret();
  const token = getCookie(COOKIE_NAME);
  let data: Partial<AuthSession> =
    (token && unseal<AuthSession>(token, secret, Date.now())) || {};
  return {
    get data() {
      return data;
    },
    update(next) {
      data = next;
      setCookie(
        COOKIE_NAME,
        seal(next, secret, Date.now() + MAX_AGE_SECONDS * 1000),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: MAX_AGE_SECONDS,
        },
      );
    },
    clear() {
      data = {};
      deleteCookie(COOKIE_NAME, { path: "/" });
    },
  };
}

export function getWebSession(): WebSession {
  const request = getRequest();
  const current = requestSessions.get(request);
  if (current) return current;
  const opened = openSession();
  requestSessions.set(request, opened);
  return opened;
}
