export type BillingCycle = "annual" | "monthly";

export type PlanFeature = {
  id: string;
  title: string;
  description: string;
  freeIncluded: boolean;
};

export const PRO_PRICING = {
  monthlyUsd: 7.99,
  annualUsd: 59.99,
  trialDays: 14,
} as const;

export const BILLING_CYCLE_OPTIONS: readonly BillingCycle[] = [
  "annual",
  "monthly",
];

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  annual: "Anual",
  monthly: "Mensual",
};

export const PRO_FEATURES: readonly PlanFeature[] = [
  {
    id: "brand-receipts",
    title: "Enlaces con tu marca",
    description:
      "Tu cliente consulta su saldo en una página con tu logo, tu color y un mensaje tuyo.",
    freeIncluded: false,
  },
  {
    id: "monthly-closing",
    title: "Cierre de cada mes",
    description:
      "Compara lo cobrado y lo apartado con el mes anterior.",
    freeIncluded: false,
  },
  {
    id: "csv-export",
    title: "Descargas para Excel",
    description:
      "Baja los abonos del mes o todos tus apartados en un archivo CSV.",
    freeIncluded: false,
  },
  {
    id: "unlimited-reservations",
    title: "Apartados, productos y clientes sin límite",
    description: "Registra todos los que necesites.",
    freeIncluded: true,
  },
  {
    id: "whatsapp-reminders",
    title: "Saldo por WhatsApp",
    description: "Envía el saldo actualizado a cada cliente.",
    freeIncluded: true,
  },
  {
    id: "cloud-sync",
    title: "Mismos datos en el teléfono y la web",
    description: "Entra con tu cuenta desde cualquier dispositivo.",
    freeIncluded: true,
  },
];

export function annualSavingsPercent(
  monthlyPrice: number,
  annualPrice: number,
): number {
  const fullYear = monthlyPrice * 12;
  if (fullYear <= 0 || annualPrice >= fullYear) return 0;
  return Math.round(((fullYear - annualPrice) / fullYear) * 100);
}

export function effectiveMonthlyPrice(
  cycle: BillingCycle,
  monthlyPrice = PRO_PRICING.monthlyUsd,
  annualPrice = PRO_PRICING.annualUsd,
): number {
  if (cycle === "monthly") return monthlyPrice;
  return Math.round((annualPrice / 12) * 100) / 100;
}
