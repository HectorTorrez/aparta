import assert from "node:assert/strict";
import test from "node:test";
import { takeFirst } from "../src/utils/collections.ts";
import { addDays, buildMonthGrid, isIsoDate } from "../src/utils/dates.ts";
import { createDebouncedWriter } from "../src/utils/debounce.ts";
import { stableIndex } from "../src/utils/hash.ts";
import {
  formatAmountInput,
  quickPaymentAmounts,
  roundCents,
  sanitizeDecimalInput,
} from "../src/utils/numbers.ts";
import { normalizeSearch } from "../src/utils/search.ts";
import { initials, money } from "../src/utils/format.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("takeFirst equivale a ordenar y cortar, conservando el orden de empates", () => {
  const items = Array.from({ length: 200 }, (_, index) => ({
    index,
    key: (index * 7919) % 13,
  }));
  const compare = (a: { key: number }, b: { key: number }) => a.key - b.key;
  for (const count of [0, 1, 3, 10, 500])
    assert.deepEqual(
      takeFirst(items, count, compare),
      items.slice().sort(compare).slice(0, count),
    );
});

test("el guardado diferido agrupa cambios seguidos en una sola escritura", async () => {
  const written: number[] = [];
  const writer = createDebouncedWriter(
    async (value: number) => void written.push(value),
    20,
  );
  writer.schedule(1);
  writer.schedule(2);
  writer.schedule(3);
  assert.deepEqual(written, []);
  await wait(40);
  assert.deepEqual(written, [3]);
});

test("forzar el guardado escribe de inmediato y no repite", async () => {
  const written: number[] = [];
  const writer = createDebouncedWriter(
    async (value: number) => void written.push(value),
    1000,
  );
  writer.schedule(7);
  await writer.flush();
  await writer.flush();
  assert.deepEqual(written, [7]);
  writer.schedule(8);
  writer.cancel();
  await writer.flush();
  assert.deepEqual(written, [7]);
});

test("un error al guardar se reporta sin romper escrituras siguientes", async () => {
  const errors: unknown[] = [];
  let fail = true;
  const written: number[] = [];
  const writer = createDebouncedWriter(
    async (value: number) => {
      if (fail) throw new Error("disco lleno");
      written.push(value);
    },
    1000,
    (error) => errors.push(error),
  );
  writer.schedule(1);
  await writer.flush();
  fail = false;
  writer.schedule(2);
  await writer.flush();
  assert.equal(errors.length, 1);
  assert.deepEqual(written, [2]);
});

test("las fechas ISO inexistentes se rechazan", () => {
  assert.equal(isIsoDate("2028-02-29"), true);
  assert.equal(isIsoDate("2026-02-29"), false);
  assert.equal(isIsoDate("2026-13-01"), false);
  assert.equal(isIsoDate("2026-1-01"), false);
  assert.equal(isIsoDate(""), false);
});

test("los formatos de texto y montos son estables", () => {
  assert.equal(roundCents(0.1 + 0.2), 0.3);
  assert.equal(roundCents(1.005), 1.01);
  assert.equal(normalizeSearch("  ÁRBOL Ñandú "), "arbol nandu");
  assert.equal(money(1234.5), "$1,234.50");
  assert.equal(initials("maría  josé fernández"), "MJ");
  assert.equal(initials(""), "");
});

test("sanitizeDecimalInput limpia texto, comas y decimales extra", () => {
  assert.equal(sanitizeDecimalInput("35,50"), "35.50");
  assert.equal(sanitizeDecimalInput("$12.345abc"), "12.34");
  assert.equal(sanitizeDecimalInput("1.2.3"), "1.23");
  assert.equal(sanitizeDecimalInput("abc"), "");
  assert.equal(formatAmountInput(25), "25");
  assert.equal(formatAmountInput(25.5), "25.50");
});

test("quickPaymentAmounts sugiere montos menores al saldo", () => {
  assert.deepEqual(quickPaymentAmounts(60), [5, 10, 20]);
  assert.deepEqual(quickPaymentAmounts(8), [4, 5]);
  assert.deepEqual(quickPaymentAmounts(0), []);
});

test("addDays suma días locales correctamente", () => {
  assert.equal(addDays("2026-11-28", 7), "2026-12-05");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("buildMonthGrid arma siempre 6 semanas fijas empezando en lunes", () => {
  const grid = buildMonthGrid(2026, 11);
  assert.equal(grid.length, 42);
  const days = grid.filter((cell) => cell.iso !== null);
  assert.equal(days.length, 31);
  assert.equal(days[0]?.iso, "2026-12-01");
  assert.equal(days[30]?.iso, "2026-12-31");
});

test("stableIndex asigna siempre el mismo color a la misma tarjeta", () => {
  assert.equal(stableIndex("AP-1020", 5), stableIndex("AP-1020", 5));
  for (const key of ["AP-1", "AP-2", "x", ""]) {
    const index = stableIndex(key, 5);
    assert.ok(index >= 0 && index < 5);
  }
  assert.equal(stableIndex("AP-1", 0), 0);
});
