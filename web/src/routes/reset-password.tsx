import { validateResetPasswordFields } from "@domain/auth";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { ButtonLink } from "@/components/ui";
import { AuthHeading } from "@/features/AuthHeading";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { resetPassword } from "@/server/auth.functions";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (raw: Record<string, unknown>): { token?: string } => ({
    token: raw.token === undefined ? undefined : String(raw.token),
  }),
  head: () => ({
    meta: [
      { title: "Crea una nueva contraseña · Aparta" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { token = "" } = Route.useSearch();
  const [done, setDone] = useState(false);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <Link to="/" className="self-start text-3xl font-bold tracking-tighter">
        aparta
      </Link>
      <main className="my-auto py-10">
        {done ? (
          <>
            <AuthHeading title="Contraseña actualizada" />
            <ButtonLink to="/login">Iniciar sesión</ButtonLink>
          </>
        ) : token ? (
          <ResetForm token={token} onDone={() => setDone(true)} />
        ) : (
          <>
            <AuthHeading
              title="Enlace no válido"
              body="Está incompleto o ya venció."
            />
            <ButtonLink to="/forgot-password">Solicitar otro enlace</ButtonLink>
          </>
        )}
      </main>
    </div>
  );
}

function ResetForm({ token, onDone }: { token: string; onDone: () => void }) {
  const send = useServerFn(resetPassword);
  const form = useAppForm({
    defaultValues: { password: "", confirmPassword: "" },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) =>
        fieldErrors(validateResetPasswordFields({ token, ...value })),
    },
    onSubmit: async ({ value }) => {
      try {
        await send({ data: { token, ...value } });
        onDone();
      } catch (cause) {
        notify(
          errorMessage(cause, "No pudimos actualizar tu contraseña."),
          "error",
        );
      }
    },
  });
  return (
    <>
      <AuthHeading
        title="Crea una nueva contraseña"
        body="Usa al menos 8 caracteres."
      />
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField
              label="Nueva contraseña"
              autoComplete="new-password"
            />
          )}
        </form.AppField>
        <form.AppField name="confirmPassword">
          {(field) => (
            <field.PasswordField
              label="Confirma la contraseña"
              autoComplete="new-password"
            />
          )}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton label="Guardar contraseña" busyLabel="Guardando…" />
        </form.AppForm>
      </Form>
    </>
  );
}
