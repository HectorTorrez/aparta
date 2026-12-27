import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  annualSavingsPercent,
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_OPTIONS,
  effectiveMonthlyPrice,
  PRO_FEATURES,
  PRO_PRICING,
} from "../src/domain/plans.ts";

test("annualSavingsPercent calcula el ahorro anual correctamente", () => {
  assert.equal(
    annualSavingsPercent(PRO_PRICING.monthlyUsd, PRO_PRICING.annualUsd),
    37,
  );
  assert.equal(annualSavingsPercent(10, 120), 0);
  assert.equal(annualSavingsPercent(10, 150), 0);
  assert.equal(annualSavingsPercent(0, 50), 0);
});

test("effectiveMonthlyPrice devuelve el precio mensual equivalente según ciclo", () => {
  assert.equal(effectiveMonthlyPrice("monthly", 7.99, 59.99), 7.99);
  assert.equal(effectiveMonthlyPrice("annual", 7.99, 59.99), 5);
});

test("los planes Pro definen ciclos y beneficios en español", () => {
  assert.deepEqual(BILLING_CYCLE_OPTIONS, ["annual", "monthly"]);
  assert.equal(BILLING_CYCLE_LABELS.annual, "Anual");
  assert.equal(BILLING_CYCLE_LABELS.monthly, "Mensual");
  assert.ok(PRO_FEATURES.length >= 4);
  assert.ok(PRO_FEATURES.some((feature) => !feature.freeIncluded));
});

test("la marca en los enlaces es gratis para todos", () => {
  const brand = PRO_FEATURES.find((feature) => feature.id === "brand-receipts");
  assert.equal(brand?.freeIncluded, true);
});

test("los precios que muestra la web coinciden con los que cobra el servidor", () => {
  const server = readFileSync("backend/internal/billing/plans.go", "utf8");
  const constant = (name: string) =>
    Number(new RegExp(`${name}\\s*=\\s*(\\d+)`).exec(server)?.[1]);
  assert.equal(constant("MonthlyPriceCents"), Math.round(PRO_PRICING.monthlyUsd * 100));
  assert.equal(constant("AnnualPriceCents"), Math.round(PRO_PRICING.annualUsd * 100));
  assert.equal(constant("TrialDays"), PRO_PRICING.trialDays);
});
