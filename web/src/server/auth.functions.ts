import {
  firstFieldError,
} from "@domain/validation";
import {
  normalizeEmail,
  validateForgotPasswordEmail,
  validateLoginFields,
  validateRegisterFields,
  validateResetPasswordFields,
  type AuthSession,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "@domain/auth";
import { createServerFn } from "@tanstack/react-start";
import { apiRequest, authedRequest } from "./api.server";
import { readText } from "./input";
import { getWebSession } from "./session.server";

function rejectInvalid(errors: Record<string, string | undefined>) {
  const message = firstFieldError(errors);
  if (message) throw new Error(message);
}

export const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async () => getWebSession().data.user ?? null,
);

export const login = createServerFn({ method: "POST" })
  .validator((data: LoginInput): LoginInput => {
    const input = {
      email: readText(data, "email"),
      password: readText(data, "password"),
    };
    rejectInvalid(validateLoginFields(input));
    return input;
  })
  .handler(async ({ data }) => {
    getWebSession().update(
      await apiRequest<AuthSession>("/auth/login", {
        method: "POST",
        body: { ...data, email: normalizeEmail(data.email) },
      }),
    );
  });

export const register = createServerFn({ method: "POST" })
  .validator((data: RegisterInput): RegisterInput => {
    const input = {
      owner: readText(data, "owner"),
      storeName: readText(data, "storeName"),
      email: readText(data, "email"),
      password: readText(data, "password"),
      confirmPassword: readText(data, "confirmPassword"),
    };
    rejectInvalid(validateRegisterFields(input));
    return input;
  })
  .handler(async ({ data }) => {
    getWebSession().update(
      await apiRequest<AuthSession>("/auth/register", {
        method: "POST",
        body: {
          owner: data.owner.trim(),
          storeName: data.storeName.trim(),
          email: normalizeEmail(data.email),
          password: data.password,
        },
      }),
    );
  });

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const session = getWebSession();
  const { accessToken, refreshToken } = session.data;
  if (refreshToken)
    await apiRequest("/auth/logout", {
      method: "POST",
      token: accessToken,
      body: { refreshToken },
    }).catch(() => undefined);
  session.clear();
});

export const requestPasswordReset = createServerFn({ method: "POST" })
  .validator((data: { email: string }) => {
    const email = readText(data, "email");
    rejectInvalid({ email: validateForgotPasswordEmail(email) });
    return { email: normalizeEmail(email) };
  })
  .handler(async ({ data }) => {
    await apiRequest("/auth/forgot-password", { method: "POST", body: data });
  });

export const resetPassword = createServerFn({ method: "POST" })
  .validator((data: ResetPasswordInput): ResetPasswordInput => {
    const input = {
      token: readText(data, "token"),
      password: readText(data, "password"),
      confirmPassword: readText(data, "confirmPassword"),
    };
    rejectInvalid(validateResetPasswordFields(input));
    return input;
  })
  .handler(async ({ data }) => {
    await apiRequest("/auth/reset-password", {
      method: "POST",
      body: { token: data.token.trim(), newPassword: data.password },
    });
  });

export const deleteAccount = createServerFn({ method: "POST" }).handler(
  async () => {
    await authedRequest("/auth/account", { method: "DELETE" });
    getWebSession().clear();
  },
);
