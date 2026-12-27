import { useStore } from "@tanstack/react-store";
import { X } from "lucide-react";
import { dismissToast, toastStore } from "@/lib/toast";
import { cx } from "./ui";

export function Toaster() {
  const toasts = useStore(toastStore, (state) => state);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 grid justify-items-center gap-2 px-4 lg:bottom-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cx(
            "pointer-events-auto flex max-w-md items-center gap-3 rounded-xl py-2 pr-2 pl-4 text-[0.9375rem] font-medium shadow-lg",
            toast.tone === "error"
              ? "bg-[#a3152c] text-white"
              : "bg-[#1f1f23] text-white",
          )}
        >
          {toast.message}
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => dismissToast(toast.id)}
            className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/15"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
