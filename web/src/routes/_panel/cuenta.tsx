import { validateProfile, validateProfileFields } from "@domain/validation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ConfirmButton } from "@/components/ConfirmButton";
import {
  fieldErrors,
  Form,
  revalidateAfterSubmit,
  useAppForm,
} from "@/components/form";
import { ButtonLink } from "@/components/ButtonLink";
import { PageHeader } from "@/components/display";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ThemePicker } from "@/features/theme/ThemePicker";
import { useLeavePanel, useSignOut } from "@/hooks/useSignOut";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { useProfile, useSaveProfile } from "@/queries/profile";
import { sessionQuery } from "@/queries/session";
import { deleteAccount } from "@/server/auth.functions";

export const Route = createFileRoute("/_panel/cuenta")({
  head: () => ({ meta: [{ title: "Cuenta · Aparta" }] }),
  component: Account,
});

function Account() {
  const { data: user } = useSuspenseQuery(sessionQuery);
  const signOut = useSignOut();
  const leave = useLeavePanel();
  const removeAccount = useServerFn(deleteAccount);

  const destroyAccount = async () => {
    try {
      await removeAccount();
    } catch (cause) {
      notify(errorMessage(cause, "No pudimos eliminar tu cuenta."), "error");
      throw cause;
    }
    await leave();
  };

  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <PageHeader title="Cuenta" />
      <ProfileForm />
      <Card>
        <CardHeader>
          <CardTitle>Apariencia</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemePicker />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sesión</CardTitle>
          <CardDescription className="text-base break-words">
            {user?.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-between gap-2">
          <Button variant="secondary" onClick={() => void signOut()}>
            Cerrar sesión
          </Button>
          <ConfirmButton
            label="Eliminar cuenta"
            title="¿Eliminar cuenta?"
            body="Se eliminarán permanentemente tu cuenta, tus productos, clientes, apartados y abonos. Esta acción no se puede deshacer."
            confirmLabel="Eliminar cuenta"
            onConfirm={destroyAccount}
          />
        </CardContent>
      </Card>
      <ButtonLink
        to="/privacy-policy"
        variant="link"
        className="justify-self-center text-muted-foreground"
      >
        Política de privacidad
      </ButtonLink>
    </div>
  );
}

function ProfileForm() {
  const profile = useProfile();
  const save = useSaveProfile();
  const form = useAppForm({
    defaultValues: { name: profile.name, owner: profile.owner },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) => fieldErrors(validateProfileFields(value)),
    },
    onSubmit: async ({ value }) => {
      const valid = validateProfile(value);
      if (!valid.ok) return;
      try {
        await save.mutateAsync(valid.value);
      } catch {
        return;
      }
      notify("Cambios guardados.");
    },
  });
  return (
    <Card>
      <CardContent>
        <Form onSubmit={form.handleSubmit}>
          <form.AppField name="name">
            {(field) => (
              <field.TextField label="Negocio" autoComplete="organization" />
            )}
          </form.AppField>
          <form.AppField name="owner">
            {(field) => (
              <field.TextField label="Tu nombre" autoComplete="name" />
            )}
          </form.AppField>
          <form.AppForm>
            <form.SubmitButton label="Guardar cambios" busyLabel="Guardando…" />
          </form.AppForm>
        </Form>
      </CardContent>
    </Card>
  );
}
