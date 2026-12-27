import { createFileRoute, Link } from "@tanstack/react-router";

const SECTIONS = [
  {
    title: "Datos que recopilamos",
    body: "Guardamos tu nombre, el nombre de tu negocio, tu correo electrónico y los datos que registras en Aparta (productos, fotos, clientes, apartados y abonos) únicamente para operar tu cuenta.",
  },
  {
    title: "Cámara y galería",
    body: "Solo accedemos a tu cámara o fotos cuando eliges agregar o actualizar la imagen de un producto. No accedemos a tu galería en segundo plano.",
  },
  {
    title: "Face ID y biometría",
    body: "Si activas el acceso biométrico, la verificación ocurre únicamente en tu dispositivo mediante el sistema operativo. Aparta nunca recibe ni almacena tus datos biométricos.",
  },
  {
    title: "Sin rastreo ni venta de datos",
    body: "No vendemos tu información ni la compartimos con redes publicitarias ni corredores de datos.",
  },
  {
    title: "Eliminación de cuenta",
    body: "Puedes eliminar permanentemente tu cuenta y todos tus registros en cualquier momento con la opción Eliminar cuenta, en la pantalla Cuenta. La eliminación borra tu perfil, productos, fotos, clientes, apartados y sesiones activas.",
  },
  {
    title: "Pagos de Aparta Pro",
    body: "Los pagos en la web se hacen en la página de Wompi, que recibe los datos de tu tarjeta. Aparta solo guarda el plan elegido, el monto, la fecha y el número de transacción.",
  },
];

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Política de privacidad de Aparta" },
      {
        name: "description",
        content:
          "Qué datos guarda Aparta, para qué los usa y cómo puedes eliminarlos.",
      },
    ],
  }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-2xl font-bold tracking-tighter">
        aparta
      </Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">
        Política de privacidad
      </h1>
      {SECTIONS.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-lg font-semibold">{section.title}</h2>
          <p className="mt-1.5 text-muted-foreground">{section.body}</p>
        </section>
      ))}
    </main>
  );
}
