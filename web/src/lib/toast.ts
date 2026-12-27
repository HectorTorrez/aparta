import { toast } from "sonner";

const ACTION_DURATION_MS = 10_000;

type ToastLink = { label: string; href: string };

export function notify(message: string, tone: "info" | "error" = "info") {
  if (tone === "error") toast.error(message);
  else toast.success(message);
}

export function notifyWithLink(message: string, { label, href }: ToastLink) {
  toast.success(message, {
    duration: ACTION_DURATION_MS,
    action: {
      label,
      onClick: () => window.open(href, "_blank", "noopener,noreferrer"),
    },
  });
}
