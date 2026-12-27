import { longDateLabel, formatLocalDate } from "../utils/dates.ts";

export type BillingStatus = {
  plan: "free" | "pro";
  proUntil: string | null;
  onTrial: boolean;
  trialAvailable: boolean;
  paymentsEnabled: boolean;
};

export type StoreBrand = {
  logoUrl: string;
  color: string;
  message: string;
};

export const EMPTY_BRAND: StoreBrand = { logoUrl: "", color: "", message: "" };

export const BRAND_MESSAGE_MAX = 160;

export const DEFAULT_RECEIPT_COLOR = "#17171A";

export const BRAND_COLORS = [
  { value: "", label: "Tinta Aparta" },
  { value: "#144A3A", label: "Bosque" },
  { value: "#2C3E50", label: "Azul noche" },
  { value: "#5B342E", label: "Terracota" },
  { value: "#3D3252", label: "Uva" },
  { value: "#5A4624", label: "Café" },
  { value: "#1F4E5F", label: "Petróleo" },
] as const;

export const receiptColor = (color: string) => color || DEFAULT_RECEIPT_COLOR;

export const isSameBrand = (left: StoreBrand, right: StoreBrand) =>
  left.logoUrl === right.logoUrl &&
  left.color === right.color &&
  left.message === right.message;

const untilLabel = (proUntil: string) =>
  longDateLabel(formatLocalDate(new Date(proUntil)));

export function describeBilling(status: BillingStatus): {
  title: string;
  detail: string;
} {
  if (status.plan === "pro" && status.proUntil) {
    const until = untilLabel(status.proUntil);
    return status.onTrial
      ? {
          title: "Estás probando Pro",
          detail: `Tu prueba termina el ${until}. Si pagas antes, sumas el tiempo que te queda.`,
        }
      : {
          title: "Tienes Aparta Pro",
          detail: `Vence el ${until}. No se renueva solo.`,
        };
  }
  if (status.proUntil) {
    return {
      title: "Tu Pro terminó",
      detail: `Venció el ${untilLabel(status.proUntil)}. Tus apartados siguen aquí.`,
    };
  }
  return {
    title: "Pon tu marca en cada apartado",
    detail: "Pagas un mes o un año. No se renueva solo.",
  };
}

const CHECKOUT_ID = /^pro-[a-f0-9]{32}$/;

export function checkoutIdFrom(
  value: string | string[] | undefined,
): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && CHECKOUT_ID.test(candidate) ? candidate : null;
}
