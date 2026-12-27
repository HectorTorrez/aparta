import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/features/landing/Landing";

const TITLE = "Aparta: la cuenta de tus apartados, siempre al día";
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
    ],
  }),
  component: Landing,
});
