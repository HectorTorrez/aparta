import { validateForgotPasswordEmail } from "@domain/auth";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { ButtonLink } from "@/components/ButtonLink";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/features/AuthHeading";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { requestPasswordReset } from "@/server/auth.functions";

export const Route = createFileRoute("/_auth/forgot-password")({
  head: () => ({
    meta: [
      { title: "Recupera tu contraseña de Aparta" },
      {
        name: "description",
        content:
          "Pide un enlace para crear una contraseña nueva en Aparta.",
      },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const send = useServerFn(requestPasswordReset);
  const [sent, setSent] = useState(false);
  const form = useAppForm({
    defaultValues: { email: "" },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) =>
        fieldErrors({ email: validateForgotPasswordEmail(value.email) }),
    },
    onSubmit: async ({ value }) => {
      try {
        await send({ data: value });
        setSent(true);
      } catch (cause) {
        notify(errorMessage(cause, "No pudimos enviar el correo."), "error");
      }
    },
  });
  if (sent)
    return (
      <>
        <AuthHeading
          title="Correo enviado"
          body="Si hay una cuenta con este correo, recibirás un enlace para crear una nueva contraseña."
        />
        <div className="grid gap-3">
          <ButtonLink to="/login">Volver a iniciar sesión</ButtonLink>
          <Button variant="secondary" onClick={() => setSent(false)}>
            Enviar de nuevo
          </Button>
        </div>
      </>
    );
  return (
    <>
      <AuthHeading
        title="Recupera tu contraseña"
        body="Te enviaremos un enlace para crear una nueva."
      />
      <Form onSubmit={form.handleSubmit}>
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
        <form.AppForm>
          <form.SubmitButton label="Enviar enlace" busyLabel="Enviando…" />
        </form.AppForm>
      </Form>
      <p className="mt-6 text-center">
        <ButtonLink to="/login" variant="link">
          Volver a iniciar sesión
        </ButtonLink>
      </p>
    </>
  );
}
