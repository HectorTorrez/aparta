import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/features/landing/Landing";

const TITLE = "Aparta: lleva la cuenta de tus apartados";
const DESCRIPTION =
  "Registra abonos, revisa cuánto te deben y envía el saldo a tus clientes por WhatsApp.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "es_SV" },
      { property: "og:image", content: "/og-image.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: "/og-image.png" },
    ],
  }),
  component: Landing,
});
