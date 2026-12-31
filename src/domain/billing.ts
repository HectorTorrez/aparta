import { longDateLabel, formatLocalDate } from "../utils/dates.ts";
import type { BillingStatus } from "./subscription.ts";

export type { BillingStatus };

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
    title: "Compara tus meses y descarga tus datos",
    detail: "Pagas un mes o un año. No se renueva solo.",
  };
}

export function describeSubscription(status: BillingStatus): {
  type: string;
  detail: string | null;
} {
  const detail = status.proUntil ? describeBilling(status).detail : null;
  if (status.plan === "free") return { type: "Gratis", detail };
  return { type: status.onTrial ? "Prueba de Pro" : "Pro", detail };
}

const CHECKOUT_ID = /^pro-[a-f0-9]{32}$/;

export function checkoutIdFrom(
  value: string | string[] | undefined,
): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && CHECKOUT_ID.test(candidate) ? candidate : null;
}

const EXPIRY_REMINDER_DAYS = 3;
const DAY_MS = 86_400_000;

export function expiringProNotice(
  status: BillingStatus,
  nowMs = Date.now(),
): string | null {
  if (status.plan !== "pro" || !status.proUntil) return null;
  const endMs = Date.parse(status.proUntil);
  if (!Number.isFinite(endMs)) return null;
  const remainingDays = (endMs - nowMs) / DAY_MS;
  if (remainingDays < 0 || remainingDays > EXPIRY_REMINDER_DAYS) return null;
  const until = untilLabel(status.proUntil);
  return status.onTrial
    ? `Tu prueba de Aparta Pro termina el ${until}. Activa un mes o un año para mantener tus cierres y descargas.`
    : `Tu plan Aparta Pro vence el ${until}. Como no se renueva solo, puedes agregar más tiempo cuando quieras.`;
}
