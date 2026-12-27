import { money } from "../utils/format.ts";
import { formatAmountInput, roundCents } from "../utils/numbers.ts";
import { checkAmount, type AmountCheck } from "./amountLimit.ts";

export type DepositChoice = { label: string; input: string };

export type DepositPlan = {
  check: AmountCheck;
  remaining: number;
  footer: string;
  choices: DepositChoice[];
};

const SHARES = [
  { label: "25%", share: 0.25 },
  { label: "50%", share: 0.5 },
];

function depositMessage(price: number, check: AmountCheck): string {
  if (check.status === "over")
    return `Te pasas por ${money(check.excess)}. El producto cuesta ${money(price)}.`;
  return check.remaining > 0
    ? `Restan ${money(check.remaining)} después del anticipo.`
    : "Queda pagado por completo.";
}

export function planDeposit(price: number, amountInput: string): DepositPlan {
  const check = checkAmount(price, amountInput);
  const choices = SHARES.map(({ label, share }) => ({
    label,
    input: formatAmountInput(roundCents(price * share)),
  }));
  choices.push({ label: "Pago total", input: formatAmountInput(price) });
  return {
    check,
    remaining: check.remaining,
    footer: depositMessage(price, check),
    choices,
  };
}
