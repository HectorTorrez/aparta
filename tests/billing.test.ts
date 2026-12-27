import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BRAND_COLORS,
  checkoutIdFrom,
  describeBilling,
  type BillingStatus,
} from "../src/domain/billing.ts";

const FREE: BillingStatus = {
  plan: "free",
  proUntil: null,
  onTrial: false,
  trialAvailable: true,
  paymentsEnabled: true,
};
const UNTIL = "2027-01-10T18:00:00Z";

test("describeBilling distingue gratis, prueba, pagado y vencido", () => {
  assert.match(describeBilling(FREE).detail, /No se renueva/);
  assert.match(
    describeBilling({ ...FREE, plan: "pro", proUntil: UNTIL, onTrial: true }).title,
    /probando/,
  );
  const active = describeBilling({ ...FREE, plan: "pro", proUntil: UNTIL });
  assert.equal(active.title, "Tienes Aparta Pro");
  assert.match(active.detail, /10 de enero de 2027/);
  assert.equal(describeBilling({ ...FREE, proUntil: UNTIL }).title, "Tu Pro terminó");
});

test("checkoutIdFrom solo acepta identificadores creados por el servidor", () => {
  const id = `pro-${"a1".repeat(16)}`;
  assert.equal(checkoutIdFrom(id), id);
  assert.equal(checkoutIdFrom([id, "x"]), id);
  assert.equal(checkoutIdFrom("../../billing"), null);
  assert.equal(checkoutIdFrom(undefined), null);
});

test("el servidor acepta los mismos colores que ofrece el editor", () => {
  const server = readFileSync("backend/internal/billing/service.go", "utf8");
  const list = /brandColors = \[\]string\{([^}]*)\}/.exec(server)?.[1] ?? "";
  assert.deepEqual(
    list.split(",").map((item) => item.trim().replaceAll('"', "")),
    BRAND_COLORS.map((color) => color.value),
  );
});
