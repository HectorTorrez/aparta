import { createStore } from "@tanstack/react-store";

export type Toast = { id: number; message: string; tone: "info" | "error" };

const VISIBLE_MS = 4500;
let nextId = 1;

export const toastStore = createStore<Toast[]>([]);

export const dismissToast = (id: number) =>
  toastStore.setState((toasts) => toasts.filter((toast) => toast.id !== id));

export function notify(message: string, tone: Toast["tone"] = "info") {
  const id = nextId++;
  toastStore.setState((toasts) => [...toasts.slice(-2), { id, message, tone }]);
  setTimeout(() => dismissToast(id), VISIBLE_MS);
}
