import assert from "node:assert/strict";
import test from "node:test";
import { checkAmount, paymentMessage } from "../src/domain/amountLimit.ts";
import { planDeposit } from "../src/domain/depositPlan.ts";

const messageFor = (balance: number, input: string) =>
  paymentMessage(balance, checkAmount(balance, input));

test("un monto vacío, en cero o inválido no llena la barra", () => {
  for (const input of ["", "0", "abc"]) {
    const check = checkAmount(40, input);
    assert.equal(check.status, "empty");
    assert.equal(check.coveredShare, 0);
    assert.equal(check.remaining, 40);
  }
});

test("un monto dentro del límite llena su proporción", () => {
  assert.deepEqual(checkAmount(40, "10"), {
    status: "within",
    remaining: 30,
    excess: 0,
    coveredShare: 0.25,
  });
  assert.equal(checkAmount(40, "40").status, "exact");
  assert.equal(checkAmount(40, "40").coveredShare, 1);
});

test("un monto mayor muestra el excedente exacto en centavos", () => {
  const check = checkAmount(40, "50");
  assert.equal(check.status, "over");
  assert.equal(check.excess, 10);
  assert.equal(check.coveredShare, 0.8);
  assert.equal(checkAmount(0.1, "0.3").excess, 0.2);
});

test("el excedente siempre se distingue en la barra", () => {
  assert.equal(checkAmount(40, "40.01").coveredShare, 0.92);
  assert.equal(checkAmount(40, "9999999").coveredShare, 0.12);
});

test("el mensaje del abono describe cada estado", () => {
  assert.equal(messageFor(40, ""), "Debe $40.00");
  assert.equal(messageFor(40, "10"), "Quedará debiendo $30.00");
  assert.equal(messageFor(40, "40"), "Queda liquidado");
  assert.equal(
    messageFor(40, "52.50"),
    "Te pasas por $12.50. Solo debe $40.00.",
  );
});

test("un anticipo mayor al precio no se anuncia como pagado", () => {
  const plan = planDeposit(40, "50");
  assert.equal(plan.check.status, "over");
  assert.equal(
    plan.footer,
    "Te pasas por $10.00. El producto cuesta $40.00.",
  );
});
