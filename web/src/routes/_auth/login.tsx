import { validateLoginFields } from "@domain/auth";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { ButtonLink } from "@/components/ButtonLink";
import { AuthHeading } from "@/features/AuthHeading";
import { errorMessage } from "@/lib/errors";
import { safeReturnPath } from "@/lib/returnPath";
import { notify } from "@/lib/toast";
import { useEnterPanel } from "@/queries/useEnterPanel";
import { login } from "@/server/auth.functions";

export const Route = createFileRoute("/_auth/login")({
  validateSearch: (raw: Record<string, unknown>): { volver?: string } => ({
    volver: safeReturnPath(raw.volver),
  }),
  head: () => ({
    meta: [
      { title: "Inicia sesión en Aparta" },
      {
        name: "description",
        content:
          "Entra a tu cuenta de Aparta para revisar tus apartados, abonos y clientes.",
      },
    ],
  }),
  component: Login,
});

function Login() {
  const { volver } = Route.useSearch();
  const send = useServerFn(login);
  const enterPanel = useEnterPanel();
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) => fieldErrors(validateLoginFields(value)),
    },
    onSubmit: async ({ value }) => {
      try {
        await send({ data: value });
      } catch (cause) {
        notify(errorMessage(cause, "No pudimos iniciar tu sesión."), "error");
        return;
      }
      await enterPanel(volver);
    },
  });
  return (
    <>
      <AuthHeading title="Inicia sesión" />
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label="Correo"
              type="email"
              autoComplete="email"
              placeholder="tu@negocio.com"
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField
              label="Contraseña"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton label="Iniciar sesión" busyLabel="Ingresando…" />
        </form.AppForm>
      </Form>
      <div className="mt-6 grid justify-items-center gap-1 text-[0.9375rem]">
        <ButtonLink to="/forgot-password" variant="link">
          ¿Olvidaste tu contraseña?
        </ButtonLink>
        <ButtonLink to="/register" variant="link">
          Crear cuenta gratis
        </ButtonLink>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          ¿Creaste tu cuenta con Apple? Pide una contraseña nueva con el correo
          que ves en Cuenta.
        </p>
      </div>
    </>
  );
}
