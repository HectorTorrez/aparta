import assert from "node:assert/strict";
import test from "node:test";
import {
  parseThemePreference,
  resolveColorScheme,
  THEME_LABELS,
  THEME_PREFERENCES,
} from "../src/domain/theme.ts";

test("parseThemePreference acepta valores válidos y usa system por defecto", () => {
  assert.equal(parseThemePreference("system"), "system");
  assert.equal(parseThemePreference("light"), "light");
  assert.equal(parseThemePreference("dark"), "dark");
  assert.equal(parseThemePreference(null), "system");
  assert.equal(parseThemePreference(undefined), "system");
  assert.equal(parseThemePreference("auto"), "system");
  assert.equal(parseThemePreference(""), "system");
});

test("resolveColorScheme respeta la preferencia explícita o sigue al sistema", () => {
  assert.equal(resolveColorScheme("dark", "light"), "dark");
  assert.equal(resolveColorScheme("light", "dark"), "light");
  assert.equal(resolveColorScheme("system", "dark"), "dark");
  assert.equal(resolveColorScheme("system", "light"), "light");
  assert.equal(resolveColorScheme("system", null), "light");
  assert.equal(resolveColorScheme("system", undefined), "light");
});

test("THEME_PREFERENCES incluye todas las opciones con etiqueta en español", () => {
  assert.deepEqual(THEME_PREFERENCES, ["system", "light", "dark"]);
  assert.equal(THEME_LABELS.system, "Sistema");
  assert.equal(THEME_LABELS.light, "Claro");
  assert.equal(THEME_LABELS.dark, "Oscuro");
});
