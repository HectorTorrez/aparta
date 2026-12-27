import assert from "node:assert/strict";
import test from "node:test";
import {
  subscriptionLabel,
  type BillingStatus,
} from "../src/domain/subscription.ts";

const FREE: BillingStatus = {
  plan: "free",
  proUntil: null,
  onTrial: false,
  trialAvailable: true,
  paymentsEnabled: true,
};

test("la suscripción se muestra como gratis o activa según el plan vigente", () => {
  assert.equal(subscriptionLabel(FREE), "Gratis");
  assert.equal(
    subscriptionLabel({ ...FREE, proUntil: "2026-01-10T18:00:00Z" }),
    "Gratis",
  );
  assert.equal(subscriptionLabel({ ...FREE, plan: "pro" }), "Activa");
});
