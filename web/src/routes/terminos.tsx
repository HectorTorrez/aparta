import { createFileRoute, Link } from "@tanstack/react-router";
import { ButtonLink } from "@/components/ButtonLink";

const SECTIONS = [
  {
    title: "Uso del servicio",
    body: "Aparta es una herramienta para que negocios y emprendedores registren productos, clientes, apartados y abonos. Al crear una cuenta te comprometes a proporcionar información veraz y a mantener la confidencialidad de tus credenciales de acceso.",
  },
  {
    title: "Tus datos y propiedad del contenido",
    body: "Toda la información que registras en Aparta (productos, fotografías, clientes, apartados y abonos) te pertenece. Nosotros únicamente la procesamos para operar el servicio y sincronizarla entre tus dispositivos.",
  },
  {
    title: "Plan gratis y Aparta Pro en la web",
    body: "El registro de productos, clientes, apartados, abonos y enlaces compartidos es gratuito. En la web puedes adquirir acceso temporal a Aparta Pro (por un mes o un año) mediante pagos únicos procesados por Wompi. Aparta Pro no se renueva automáticamente ni guarda los datos de tu tarjeta; al vencer el periodo contratado, tu cuenta regresa al plan gratis conservando todos tus datos.",
  },
  {
    title: "Prueba gratuita y reembolsos",
    body: "Antes de pagar, puedes activar una prueba gratuita de Aparta Pro sin ingresar tarjeta. Si ocurre un cobro duplicado o un error técnico al procesar tu pago en Wompi, escríbenos a soporte@aparta.app dentro de los 7 días siguientes con tu número de transacción para revisarlo y gestionar el reembolso correspondiente.",
  },
  {
    title: "Uso aceptable y disponibilidad",
    body: "No está permitido usar Aparta para actividades ilícitas, almacenar contenido infractor ni intentar vulnerar la seguridad del servicio. Trabajamos para mantener la plataforma disponible de forma continua, aunque pueden ocurrir mantenimientos programados o interrupciones ajenas a nuestro control.",
  },
  {
    title: "Cancelación y eliminación de cuenta",
    body: "Puedes dejar de usar Aparta o eliminar permanentemente tu cuenta y todos tus datos en cualquier momento desde la sección Cuenta en la app o en la web.",
  },
  {
    title: "Contacto",
    body: "Si tienes dudas sobre estos términos o necesitas asistencia, escríbenos a soporte@aparta.app.",
  },
];

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos de servicio · Aparta" },
      {
        name: "description",
        content:
          "Condiciones de uso del servicio, pagos de Aparta Pro, privacidad y eliminación de cuenta.",
      },
    ],
  }),
  component: TermsOfService,
});

function TermsOfService() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-2xl font-bold tracking-tighter">
        aparta
      </Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">
        Términos de servicio
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Última actualización: diciembre de 2026
      </p>
      {SECTIONS.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-lg font-semibold">{section.title}</h2>
          <p className="mt-1.5 text-muted-foreground">{section.body}</p>
        </section>
      ))}
      <div className="mt-10 flex flex-wrap gap-4 border-t border-border pt-6">
        <ButtonLink to="/privacy-policy" variant="link" className="px-0">
          Política de privacidad
        </ButtonLink>
        <ButtonLink to="/soporte" variant="link" className="px-0">
          Ayuda y soporte
        </ButtonLink>
      </div>
    </main>
  );
}
