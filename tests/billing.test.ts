import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  checkoutIdFrom,
  describeBilling,
  describeSubscription,
  expiringProNotice,
  type BillingStatus,
} from "../src/domain/billing.ts";
import { BRAND_COLORS } from "../src/domain/brand.ts";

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

test("describeSubscription indica el tipo de suscripción y su vigencia", () => {
  const pro: BillingStatus = { ...FREE, plan: "pro", proUntil: UNTIL };
  assert.deepEqual(describeSubscription(FREE), { type: "Gratis", detail: null });
  assert.equal(describeSubscription(pro).type, "Pro");
  assert.match(describeSubscription(pro).detail ?? "", /Vence el 10 de enero/);
  assert.equal(
    describeSubscription({ ...pro, onTrial: true }).type,
    "Prueba de Pro",
  );
  const expired = describeSubscription({ ...FREE, proUntil: UNTIL });
  assert.equal(expired.type, "Gratis");
  assert.match(expired.detail ?? "", /Venció el 10 de enero/);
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

test("expiringProNotice avisa solo cuando Pro vence en los próximos 3 días", () => {
  const now = Date.parse("2027-01-08T12:00:00Z");
  assert.equal(expiringProNotice(FREE, now), null);
  assert.equal(
    expiringProNotice({ ...FREE, plan: "pro", proUntil: "2027-01-20T12:00:00Z" }, now),
    null,
  );
  assert.match(
    expiringProNotice({ ...FREE, plan: "pro", proUntil: UNTIL, onTrial: true }, now) ?? "",
    /Tu prueba de Aparta Pro termina/,
  );
  assert.match(
    expiringProNotice({ ...FREE, plan: "pro", proUntil: UNTIL }, now) ?? "",
    /Tu plan Aparta Pro vence/,
  );
  assert.equal(
    expiringProNotice({ ...FREE, plan: "pro", proUntil: "2027-01-07T12:00:00Z" }, now),
    null,
  );
});
