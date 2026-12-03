import assert from "node:assert/strict";
import test from "node:test";
import {
  salvadorLocalDigits,
  formatSalvadorPhone,
  storedSalvadorPhone,
} from "../src/utils/phone.ts";
import { formatLocalDate } from "../src/utils/dates.ts";

test("el teléfono se agrupa mientras se escribe y se puede vaciar", () => {
  assert.equal(formatSalvadorPhone("7"), "7");
  assert.equal(formatSalvadorPhone("7000"), "7000");
  assert.equal(formatSalvadorPhone("70001"), "7000 1");
  assert.equal(formatSalvadorPhone("70001234"), "7000 1234");
  assert.equal(formatSalvadorPhone(""), "");
  assert.equal(storedSalvadorPhone(""), "");
});
test("pegar formatos locales e internacionales no duplica +503", () => {
  for (const value of [
    "7000-1234",
    "+503 7000 1234",
    "50370001234",
    "00503 7000 1234",
  ]) {
    assert.equal(salvadorLocalDigits(value), "70001234");
    assert.equal(storedSalvadorPhone(value), "50370001234");
  }
});
test("un número local que empieza por 503 conserva sus ocho dígitos", () => {
  assert.equal(salvadorLocalDigits("50301234"), "50301234");
  assert.equal(storedSalvadorPhone("50301234"), "50350301234");
  assert.equal(salvadorLocalDigits("700012345"), "70001234");
});
test("la fecha seleccionada se guarda como día local, sin conversión a UTC", () => {
  assert.equal(formatLocalDate(new Date(2026, 10, 8, 23, 59)), "2026-11-08");
  assert.equal(formatLocalDate(new Date(2027, 0, 1, 0, 1)), "2027-01-01");
});

test("escribir de más en un teléfono local que empieza por 503 no borra el prefijo", () => {
  assert.equal(salvadorLocalDigits("503012349"), "50301234");
  assert.equal(salvadorLocalDigits("5030 12349"), "50301234");
});
