import assert from "node:assert/strict";
import test from "node:test";
import {
  hasAuthErrors,
  isSessionExpired,
  isValidEmail,
  normalizeEmail,
  parseStoredSession,
  passwordStrength,
  validateForgotPasswordEmail,
  validateLoginFields,
  validateRegisterBusinessStep,
  validateRegisterCredentialsStep,
  validateRegisterFields,
  validateResetPasswordFields,
} from "../src/domain/auth.ts";

test("normaliza y valida correos electrónicos", () => {
  assert.equal(normalizeEmail("  Hola@Negocio.COM "), "hola@negocio.com");
  assert.equal(isValidEmail("hola@negocio.com"), true);
  assert.equal(isValidEmail("invalido"), false);
  assert.equal(isValidEmail("a@b"), false);
});

test("calcula la fortaleza de la contraseña", () => {
  assert.equal(passwordStrength("").score, 0);
  assert.equal(passwordStrength("abc").score, 1);
  assert.equal(passwordStrength("Abcdefgh").score, 2);
  assert.equal(passwordStrength("Aparta2026!").score, 3);
});

test("validateLoginFields reporta errores por campo y pasa con datos válidos", () => {
  const invalid = validateLoginFields({ email: "mal", password: "123" });
  assert.equal(hasAuthErrors(invalid), true);
  assert.ok(invalid.email);
  assert.ok(invalid.password);

  const valid = validateLoginFields({
    email: "valeria@tienda.com",
    password: "password123",
  });
  assert.equal(hasAuthErrors(valid), false);
});

test("validateRegisterFields exige coincidencia de contraseñas y campos completos", () => {
  const invalid = validateRegisterFields({
    owner: "A",
    storeName: "",
    email: "x",
    password: "short",
    confirmPassword: "other",
  });
  assert.ok(invalid.owner);
  assert.ok(invalid.storeName);
  assert.ok(invalid.email);
  assert.ok(invalid.password);
  assert.ok(invalid.confirmPassword);

  const valid = validateRegisterFields({
    owner: "Valeria",
    storeName: "Tienda Aurora",
    email: "valeria@aurora.sv",
    password: "Password123",
    confirmPassword: "Password123",
  });
  assert.equal(hasAuthErrors(valid), false);
});

test("valida cada paso del registro por separado", () => {
  const badBusiness = validateRegisterBusinessStep({
    owner: "V",
    storeName: "",
  });
  assert.equal(hasAuthErrors(badBusiness), true);
  assert.ok(badBusiness.owner);
  assert.ok(badBusiness.storeName);

  const okBusiness = validateRegisterBusinessStep({
    owner: "Valeria Gómez",
    storeName: "Tienda Aurora",
  });
  assert.equal(hasAuthErrors(okBusiness), false);

  const badCredentials = validateRegisterCredentialsStep({
    email: "mal",
    password: "123",
    confirmPassword: "456",
  });
  assert.equal(hasAuthErrors(badCredentials), true);
  assert.ok(badCredentials.email);
  assert.ok(badCredentials.password);
  assert.ok(badCredentials.confirmPassword);

  const okCredentials = validateRegisterCredentialsStep({
    email: "valeria@aurora.sv",
    password: "Password123",
    confirmPassword: "Password123",
  });
  assert.equal(hasAuthErrors(okCredentials), false);
});

test("validateForgotPasswordEmail valida el correo de recuperación", () => {
  assert.ok(validateForgotPasswordEmail(""));
  assert.ok(validateForgotPasswordEmail("sin-arroba"));
  assert.equal(validateForgotPasswordEmail("valeria@aurora.sv"), undefined);
});

test("parseStoredSession valida y detecta expiración de sesión", () => {
  const raw = JSON.stringify({
    accessToken: "jwt-token",
    refreshToken: "refresh-token",
    expiresAt: 2000,
    user: {
      id: "u1",
      email: "valeria@aurora.sv",
      owner: "Valeria",
      storeName: "Aurora",
      provider: "google",
    },
  });
  const session = parseStoredSession(raw);
  assert.ok(session);
  assert.equal(session.user.provider, "google");
  assert.equal(isSessionExpired(session, 1500), false);
  assert.equal(isSessionExpired(session, 2000), true);
  assert.equal(parseStoredSession("{roto"), null);
  assert.equal(parseStoredSession(JSON.stringify({ accessToken: "" })), null);
});

test("validateResetPasswordFields exige token, longitud y confirmación", () => {
  const missing = validateResetPasswordFields({
    token: "",
    password: "",
    confirmPassword: "",
  });
  assert.ok(missing.token);
  assert.ok(missing.password);
  assert.ok(missing.confirmPassword);

  assert.ok(
    validateResetPasswordFields({
      token: "t",
      password: "corta",
      confirmPassword: "corta",
    }).password,
  );
  assert.ok(
    validateResetPasswordFields({
      token: "t",
      password: "NuevaClave2026",
      confirmPassword: "OtraClave2026",
    }).confirmPassword,
  );
  assert.equal(
    hasAuthErrors(
      validateResetPasswordFields({
        token: "t",
        password: "NuevaClave2026",
        confirmPassword: "NuevaClave2026",
      }),
    ),
    false,
  );
});
