import { money } from "../utils/format.ts";
import { formatAmountInput, parseAmount, roundCents } from "../utils/numbers.ts";

export type DepositChoice = { label: string; input: string };

export type DepositPlan = {
  remaining: number;
  footer: string;
  choices: DepositChoice[];
};

const SHARES = [
  { label: "25%", share: 0.25 },
  { label: "50%", share: 0.5 },
];

export function planDeposit(price: number, amountInput: string): DepositPlan {
  const parsed = parseAmount(amountInput);
  const deposit = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  const remaining = Math.max(0, roundCents(price - deposit));
  const choices = SHARES.map(({ label, share }) => {
    const value = roundCents(price * share);
    return { label: `${label} · ${money(value)}`, input: formatAmountInput(value) };
  });
  choices.push({ label: "Pago total", input: formatAmountInput(price) });
  return {
    remaining,
    footer:
      remaining > 0
        ? `Restan ${money(remaining)} después del anticipo.`
        : "Queda pagado por completo.",
    choices,
  };
}
