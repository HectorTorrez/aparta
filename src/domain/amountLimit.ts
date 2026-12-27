import { money } from "../utils/format.ts";
import { parseAmount, roundCents } from "../utils/numbers.ts";

export type AmountStatus = "empty" | "within" | "exact" | "over";

export type AmountCheck = {
  status: AmountStatus;
  remaining: number;
  excess: number;
  coveredShare: number;
};

const MIN_COVERED_SHARE_WHEN_OVER = 0.12;
const MAX_COVERED_SHARE_WHEN_OVER = 0.92;

export function checkAmount(limit: number, input: string): AmountCheck {
  const parsed = parseAmount(input);
  const amount = Number.isFinite(parsed) ? parsed : 0;
  if (!(amount > 0))
    return { status: "empty", remaining: limit, excess: 0, coveredShare: 0 };
  if (amount > limit)
    return {
      status: "over",
      remaining: 0,
      excess: roundCents(amount - limit),
      coveredShare: Math.min(
        MAX_COVERED_SHARE_WHEN_OVER,
        Math.max(MIN_COVERED_SHARE_WHEN_OVER, limit / amount),
      ),
    };
  const remaining = roundCents(limit - amount);
  return {
    status: remaining > 0 ? "within" : "exact",
    remaining,
    excess: 0,
    coveredShare: amount / limit,
  };
}

export function paymentMessage(balance: number, check: AmountCheck): string {
  switch (check.status) {
    case "empty":
      return `Debe ${money(balance)}`;
    case "within":
      return `Quedará debiendo ${money(check.remaining)}`;
    case "exact":
      return "Queda liquidado";
    case "over":
      return `Te pasas por ${money(check.excess)}. Solo debe ${money(balance)}.`;
  }
}
