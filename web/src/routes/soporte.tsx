import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { ButtonLink, ExternalButton } from "@/components/ButtonLink";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SUPPORT_EMAIL = "soporte@aparta.app";

const TOPICS = [
  {
    title: "Acceso a tu cuenta",
    body: "Si olvidaste tu contraseña, puedes crear una nueva desde la pantalla de inicio de sesión. Tu cuenta funciona con el mismo correo en iPhone, Android y la web.",
  },
  {
    title: "Apartados, abonos y enlaces",
    body: "Cada apartado tiene un enlace único que puedes enviar por WhatsApp para que tu cliente consulte su saldo y su historial de abonos sin instalar nada.",
  },
  {
    title: "Respaldo y eliminación de datos",
    body: "Tus productos, clientes y apartados se guardan de forma segura en tu cuenta. Puedes eliminar permanentemente tu cuenta y todos tus datos en cualquier momento desde Cuenta.",
  },
];

export const Route = createFileRoute("/soporte")({
  head: () => ({
    meta: [
      { title: "Soporte · Aparta" },
      {
        name: "description",
        content:
          "Ayuda y contacto de soporte para tu cuenta de Aparta en teléfono y web.",
      },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-2xl font-bold tracking-tighter">
        aparta
      </Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">
        Ayuda y soporte
      </h1>
      <p className="mt-3 text-muted-foreground">
        ¿Necesitas ayuda con tu cuenta, tus apartados o algún problema técnico?
        Escríbenos y te respondemos en menos de 24 horas hábiles.
      </p>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Contacto directo</CardTitle>
          <CardDescription className="text-base">
            Envíanos un correo desde la dirección asociada a tu cuenta para
            atenderte más rápido.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <ExternalButton href={`mailto:${SUPPORT_EMAIL}?subject=Soporte%20Aparta`}>
            <Mail aria-hidden /> {SUPPORT_EMAIL}
          </ExternalButton>
          <ButtonLink to="/eliminar-cuenta" variant="secondary">
            Cómo eliminar tu cuenta
          </ButtonLink>
        </CardContent>
      </Card>

      <div className="mt-10 grid gap-6">
        {TOPICS.map((topic) => (
          <section key={topic.title}>
            <h2 className="text-lg font-semibold">{topic.title}</h2>
            <p className="mt-1.5 text-muted-foreground">{topic.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6">
        <ButtonLink to="/privacy-policy" variant="link" className="px-0">
          Política de privacidad
        </ButtonLink>
        <ButtonLink to="/terminos" variant="link" className="px-0">
          Términos de servicio
        </ButtonLink>
      </div>
    </main>
  );
}
