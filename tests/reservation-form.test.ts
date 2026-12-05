import assert from "node:assert/strict";
import test from "node:test";
import { suggestClients, type ClientSummary } from "../src/domain/clients.ts";
import { planDeposit } from "../src/domain/depositPlan.ts";

test("planDeposit calcula el saldo y las opciones de anticipo", () => {
  const plan = planDeposit(40, "10");
  assert.equal(plan.remaining, 30);
  assert.equal(plan.footer, "Restan $30.00 después del anticipo.");
  assert.deepEqual(
    plan.choices.map((choice) => choice.input),
    ["10", "20", "40"],
  );
  assert.equal(planDeposit(40, "40").footer, "Queda pagado por completo.");
  assert.equal(planDeposit(40, "abc").remaining, 40);
});

test("suggestClients oculta la sugerencia cuando el nombre ya coincide", () => {
  const client = (name: string): ClientSummary => ({
    key: name,
    name,
    phone: "",
    pending: 0,
    reservationId: `AP-${name}`,
    reservationCount: 1,
  });
  const clients = [client("Ana Martínez"), client("Ana López")];
  assert.equal(suggestClients(clients, "ana").length, 2);
  assert.equal(suggestClients(clients, "Ana López").length, 0);
  assert.equal(suggestClients(clients, "  ").length, 0);
});
