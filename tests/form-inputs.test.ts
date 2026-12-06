import assert from "node:assert/strict";
import test from "node:test";
import {
  composeInternationalPhone,
  formatLocalPhone,
  formatStoredPhone,
  isValidPhone,
  splitInternationalPhone,
  storedPhone,
} from "../src/utils/phone.ts";
import { formatLocalDate } from "../src/utils/dates.ts";

test("el teléfono se agrupa según el país y se puede vaciar", () => {
  assert.equal(formatLocalPhone("7", "503"), "7");
  assert.equal(formatLocalPhone("70001234", "503"), "7000 1234");
  assert.equal(formatLocalPhone("2135550147", "1"), "213 555 0147");
  assert.equal(formatLocalPhone("5512345678", "52"), "55 1234 5678");
  assert.equal(formatLocalPhone("612345678", "34"), "612 345 678");
  assert.equal(formatLocalPhone("", "503"), "");
  assert.equal(storedPhone(""), "");
});

test("pegar formatos locales e internacionales conserva el código correcto", () => {
  for (const value of [
    "7000-1234",
    "+503 7000 1234",
    "50370001234",
    "00503 7000 1234",
  ]) {
    assert.equal(storedPhone(value), "50370001234");
    assert.equal(isValidPhone(value), true);
  }
  assert.equal(storedPhone("+1 (213) 555-0147"), "12135550147");
  assert.equal(storedPhone("+52 55 1234 5678"), "525512345678");
  assert.equal(storedPhone("+502 5555 1234"), "50255551234");
  assert.equal(storedPhone("+34 612 345 678"), "34612345678");
  assert.equal(storedPhone("+81 90 1234 5678"), "819012345678");
});

test("splitInternationalPhone y composeInternationalPhone preservan cualquier país", () => {
  assert.deepEqual(splitInternationalPhone("+1 213 555 0147"), {
    dialCode: "1",
    local: "2135550147",
  });
  assert.deepEqual(splitInternationalPhone("+52 55 1234 5678"), {
    dialCode: "52",
    local: "5512345678",
  });
  assert.deepEqual(splitInternationalPhone("50370001234"), {
    dialCode: "503",
    local: "70001234",
  });
  assert.equal(composeInternationalPhone("1", "2135550147"), "+12135550147");
  assert.equal(composeInternationalPhone("503", ""), "");
});

test("isValidPhone acepta números internacionales válidos y rechaza incompletos", () => {
  assert.equal(isValidPhone(""), true);
  assert.equal(isValidPhone("+12135550147"), true);
  assert.equal(isValidPhone("+525512345678"), true);
  assert.equal(isValidPhone("+34612345678"), true);
  assert.equal(isValidPhone("+819012345678"), true);
  assert.equal(isValidPhone("7000"), false);
  assert.equal(isValidPhone("+5037000"), false);
  assert.equal(isValidPhone("+1555"), false);
  assert.equal(isValidPhone("+1234567890123456"), false);
});

test("formatStoredPhone formatea números de distintos países", () => {
  assert.equal(formatStoredPhone("50370001234"), "+503 7000 1234");
  assert.equal(formatStoredPhone("12135550147"), "+1 213 555 0147");
  assert.equal(formatStoredPhone("525512345678"), "+52 55 1234 5678");
  assert.equal(formatStoredPhone("34612345678"), "+34 612 345 678");
  assert.equal(formatStoredPhone("819012345678"), "+819012345678");
});

test("la fecha seleccionada se guarda como día local, sin conversión a UTC", () => {
  assert.equal(formatLocalDate(new Date(2026, 10, 8, 23, 59)), "2026-11-08");
  assert.equal(formatLocalDate(new Date(2027, 0, 1, 0, 1)), "2027-01-01");
});
