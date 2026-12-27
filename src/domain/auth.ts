import { hasFieldErrors } from "./validation.ts";
import {
  EMAIL_MAX,
  PASSWORD_MAX,
  PERSON_NAME_MAX,
  STORE_NAME_MAX,
} from "./limits.ts";

export type AuthMethod = "email" | "google" | "apple";

export type AuthUser = {
  id: string;
  email: string;
  owner: string;
  storeName: string;
  provider: AuthMethod;
};

export type AuthSession = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  user: AuthUser;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterBusinessInput = {
  owner: string;
  storeName: string;
};

export type RegisterCredentialsInput = {
  email: string;
  password: string;
  confirmPassword: string;
};

export type RegisterInput = RegisterBusinessInput & RegisterCredentialsInput;

export type LoginFieldErrors = {
  email?: string;
  password?: string;
};

export type RegisterBusinessFieldErrors = {
  owner?: string;
  storeName?: string;
};

export type RegisterCredentialsFieldErrors = {
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export type RegisterFieldErrors = RegisterBusinessFieldErrors &
  RegisterCredentialsFieldErrors;

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3;
  label: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(value));
}

const utf8Length = (value: string) => new TextEncoder().encode(value).length;

const exceedsPasswordMax = (password: string) =>
  utf8Length(password) > PASSWORD_MAX;

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: "" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score: 1, label: "Débil" };
  if (score === 2) return { score: 2, label: "Media" };
  return { score: 3, label: "Fuerte" };
}

export function validateLoginFields(input: LoginInput): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const email = input.email.trim();
  if (!email) errors.email = "Escribe tu correo electrónico.";
  else if (email.length > EMAIL_MAX)
    errors.email = `Usa máximo ${EMAIL_MAX} caracteres en tu correo.`;
  else if (!isValidEmail(email))
    errors.email = "Escribe un correo electrónico válido.";
  if (!input.password) errors.password = "Escribe tu contraseña.";
  else if (input.password.length < 6)
    errors.password = "La contraseña debe tener al menos 6 caracteres.";
  else if (exceedsPasswordMax(input.password))
    errors.password = `Usa máximo ${PASSWORD_MAX} caracteres en tu contraseña.`;
  return errors;
}

export function validateRegisterBusinessStep(
  input: RegisterBusinessInput,
): RegisterBusinessFieldErrors {
  const errors: RegisterBusinessFieldErrors = {};
  if (!input.owner.trim()) errors.owner = "Escribe tu nombre.";
  else if (input.owner.trim().length < 2)
    errors.owner = "Tu nombre debe tener al menos 2 caracteres.";
  else if (Array.from(input.owner.trim()).length > PERSON_NAME_MAX)
    errors.owner = `Usa máximo ${PERSON_NAME_MAX} caracteres.`;
  if (!input.storeName.trim())
    errors.storeName = "Escribe el nombre de tu negocio.";
  else if (input.storeName.trim().length < 2)
    errors.storeName = "El nombre del negocio debe tener al menos 2 caracteres.";
  else if (Array.from(input.storeName.trim()).length > STORE_NAME_MAX)
    errors.storeName = `Usa máximo ${STORE_NAME_MAX} caracteres.`;
  return errors;
}

export function validateRegisterCredentialsStep(
  input: RegisterCredentialsInput,
): RegisterCredentialsFieldErrors {
  const errors: RegisterCredentialsFieldErrors = {};
  const email = input.email.trim();
  if (!email) errors.email = "Escribe tu correo electrónico.";
  else if (email.length > EMAIL_MAX)
    errors.email = `Usa máximo ${EMAIL_MAX} caracteres en tu correo.`;
  else if (!isValidEmail(email))
    errors.email = "Escribe un correo electrónico válido.";
  if (!input.password) errors.password = "Crea una contraseña.";
  else if (input.password.length < 8)
    errors.password = "Usa al menos 8 caracteres.";
  else if (exceedsPasswordMax(input.password))
    errors.password = `Usa máximo ${PASSWORD_MAX} caracteres en tu contraseña.`;
  if (!input.confirmPassword)
    errors.confirmPassword = "Confirma tu contraseña.";
  else if (input.confirmPassword !== input.password)
    errors.confirmPassword = "Las contraseñas no coinciden.";
  return errors;
}

export function validateRegisterFields(
  input: RegisterInput,
): RegisterFieldErrors {
  return {
    ...validateRegisterBusinessStep(input),
    ...validateRegisterCredentialsStep(input),
  };
}

export function validateForgotPasswordEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return "Escribe tu correo electrónico.";
  if (trimmed.length > EMAIL_MAX)
    return `Usa máximo ${EMAIL_MAX} caracteres en tu correo.`;
  if (!isValidEmail(trimmed)) return "Escribe un correo electrónico válido.";
  return undefined;
}

export type ResetPasswordInput = {
  token: string;
  password: string;
  confirmPassword: string;
};

export type ResetPasswordFieldErrors = Partial<
  Record<keyof ResetPasswordInput, string>
>;

export function validateResetPasswordFields(
  input: ResetPasswordInput,
): ResetPasswordFieldErrors {
  const errors: ResetPasswordFieldErrors = {};
  if (!input.token.trim())
    errors.token = "El enlace de recuperación no es válido. Solicita uno nuevo.";
  if (!input.password) errors.password = "Crea una nueva contraseña.";
  else if (input.password.length < 8)
    errors.password = "Usa al menos 8 caracteres.";
  else if (exceedsPasswordMax(input.password))
    errors.password = `Usa máximo ${PASSWORD_MAX} caracteres en tu contraseña.`;
  if (!input.confirmPassword)
    errors.confirmPassword = "Confirma tu contraseña.";
  else if (input.confirmPassword !== input.password)
    errors.confirmPassword = "Las contraseñas no coinciden.";
  return errors;
}

export function hasAuthErrors(
  errors: Record<string, string | undefined>,
): boolean {
  return hasFieldErrors(errors);
}

export function isSessionExpired(
  session: AuthSession,
  now: number = Date.now(),
): boolean {
  return typeof session.expiresAt === "number" && session.expiresAt <= now;
}

const REJECTED_SESSION_STATUSES = new Set([400, 401]);

export const isSessionRejected = (status: number | undefined): boolean =>
  status !== undefined && REJECTED_SESSION_STATUSES.has(status);

export function parseStoredSession(raw: string): AuthSession | null {
  try {
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.accessToken !== "string" ||
      !parsed.accessToken ||
      !parsed.user ||
      typeof parsed.user.id !== "string" ||
      typeof parsed.user.email !== "string" ||
      typeof parsed.user.owner !== "string" ||
      typeof parsed.user.storeName !== "string"
    ) {
      return null;
    }
    const provider: AuthMethod =
      parsed.user.provider === "google" || parsed.user.provider === "apple"
        ? parsed.user.provider
        : "email";
    return {
      accessToken: parsed.accessToken,
      refreshToken:
        typeof parsed.refreshToken === "string"
          ? parsed.refreshToken
          : undefined,
      expiresAt:
        typeof parsed.expiresAt === "number" ? parsed.expiresAt : undefined,
      user: {
        id: parsed.user.id,
        email: parsed.user.email,
        owner: parsed.user.owner,
        storeName: parsed.user.storeName,
        provider,
      },
    };
  } catch {
    return null;
  }
}
