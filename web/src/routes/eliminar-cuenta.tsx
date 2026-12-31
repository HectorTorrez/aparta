import { createFileRoute, Link } from "@tanstack/react-router";
import { ButtonLink } from "@/components/ButtonLink";

const DELETED_DATA = [
  "Tu perfil, nombre de negocio, correo electrónico e identificador de cuenta.",
  "Todos tus productos, fotografías, clientes, apartados y abonos registrados.",
  "Todas tus sesiones activas y la autorización de Iniciar sesión con Apple, si usaste ese método.",
];

export const Route = createFileRoute("/eliminar-cuenta")({
  head: () => ({
    meta: [
      { title: "Eliminar cuenta en Aparta" },
      {
        name: "description",
        content:
          "Cómo eliminar permanentemente tu cuenta de Aparta y todos tus datos desde la app o la web.",
      },
    ],
  }),
  component: DeleteAccountGuide,
});

function DeleteAccountGuide() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link to="/" className="text-2xl font-bold tracking-tighter">
        aparta
      </Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">
        Eliminar tu cuenta
      </h1>
      <p className="mt-3 text-muted-foreground">
        Puedes eliminar permanentemente tu cuenta de Aparta y todos tus datos en
        cualquier momento, desde la app o desde la web. La eliminación es
        inmediata y no se puede deshacer.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Desde la web</h2>
        <p className="mt-1.5 text-muted-foreground">
          Inicia sesión en tu cuenta, abre la sección Cuenta y selecciona
          Eliminar cuenta.
        </p>
        <div className="mt-4">
          <ButtonLink to="/cuenta" variant="destructive">
            Ir a mi cuenta para eliminarla
          </ButtonLink>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Desde la app móvil</h2>
        <p className="mt-1.5 text-muted-foreground">
          Abre Aparta, entra a Cuenta y toca Eliminar cuenta al final de la
          pantalla.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Datos que se eliminan</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted-foreground">
          {DELETED_DATA.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <ButtonLink to="/privacy-policy" variant="link" className="px-0">
          Ver política de privacidad
        </ButtonLink>
      </div>
    </main>
  );
}
