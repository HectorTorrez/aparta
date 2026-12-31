import { validateRegisterFields } from "@domain/auth";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { ButtonLink } from "@/components/ButtonLink";
import { AuthHeading } from "@/features/AuthHeading";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { useEnterPanel } from "@/queries/useEnterPanel";
import { register } from "@/server/auth.functions";

export const Route = createFileRoute("/_auth/register")({
  head: () => ({
    meta: [
      { title: "Crea tu cuenta en Aparta" },
      {
        name: "description",
        content:
          "Crea tu cuenta gratis y empieza a llevar la cuenta de los apartados de tu negocio.",
      },
    ],
  }),
  component: Register,
});

function Register() {
  const send = useServerFn(register);
  const enterPanel = useEnterPanel();
  const form = useAppForm({
    defaultValues: {
      owner: "",
      storeName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) => fieldErrors(validateRegisterFields(value)),
    },
    onSubmit: async ({ value }) => {
      try {
        await send({ data: value });
      } catch (cause) {
        notify(errorMessage(cause, "No pudimos crear tu cuenta."), "error");
        return;
      }
      await enterPanel();
    },
  });
  return (
    <>
      <AuthHeading title="Crea tu cuenta" />
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="owner">
          {(field) => (
            <field.TextField
              label="Tu nombre"
              autoComplete="name"
              placeholder="Valeria Gómez"
            />
          )}
        </form.AppField>
        <form.AppField name="storeName">
          {(field) => (
            <field.TextField
              label="Nombre de tu negocio"
              autoComplete="organization"
              placeholder="Tienda Aurora"
            />
          )}
        </form.AppField>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label="Correo electrónico"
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
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
            />
          )}
        </form.AppField>
        <form.AppField name="confirmPassword">
          {(field) => (
            <field.PasswordField
              label="Confirmar contraseña"
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
            />
          )}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton label="Crear cuenta" busyLabel="Creando cuenta…" />
        </form.AppForm>
      </Form>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Al crear tu cuenta aceptas los{" "}
        <Link to="/terminos" className="underline underline-offset-4">
          Términos de servicio
        </Link>{" "}
        y la{" "}
        <Link to="/privacy-policy" className="underline underline-offset-4">
          Política de privacidad
        </Link>
        .
      </p>
      <p className="mt-4 text-center text-[0.9375rem]">
        <ButtonLink to="/login" variant="link">
          Ya tengo cuenta
        </ButtonLink>
      </p>
    </>
  );
}
