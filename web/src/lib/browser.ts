import { notify } from "./toast";

const PAYMENT_HOST = /(^|\.)wompi\.sv$/;
const PRO_INTENT_KEY = "aparta-pro-intent";

export function openPaymentPage(url: string) {
  const target = new URL(url);
  if (target.protocol !== "https:" || !PAYMENT_HOST.test(target.hostname))
    throw new Error("La dirección de pago no es válida.");
  window.location.assign(target.href);
}

export function downloadCsv(filename: string, content: string) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string, confirmation: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify(confirmation);
  } catch {
    notify("No pudimos copiar el texto. Inténtalo de nuevo.", "error");
  }
}

export const rememberProIntent = () =>
  sessionStorage.setItem(PRO_INTENT_KEY, "1");

export function takeProIntent(): boolean {
  const wanted = sessionStorage.getItem(PRO_INTENT_KEY) === "1";
  sessionStorage.removeItem(PRO_INTENT_KEY);
  return wanted;
}

export const readSidebarOpen = () =>
  !document.cookie.split("; ").includes("sidebar_state=false");
