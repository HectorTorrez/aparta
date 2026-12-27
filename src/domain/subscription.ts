export type BillingStatus = {
  plan: "free" | "pro";
  proUntil: string | null;
  onTrial: boolean;
  trialAvailable: boolean;
  paymentsEnabled: boolean;
};

export const subscriptionLabel = ({ plan }: BillingStatus) =>
  plan === "pro" ? "Activa" : "Gratis";
