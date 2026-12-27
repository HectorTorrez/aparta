import { validateProfile, validateProfileFields } from "@domain/validation";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ConfirmButton } from "@/components/ConfirmButton";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { Button, Card, PageHeader, SectionTitle } from "@/components/ui";
import { ThemePicker } from "@/features/theme/ThemePicker";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { useProfile, useSaveProfile } from "@/queries/profile";
import { sessionQuery } from "@/queries/session";
import { deleteAccount, logout } from "@/server/auth.functions";

export const Route = createFileRoute("/_panel/cuenta")({
  head: () => ({ meta: [{ title: "Cuenta · Aparta" }] }),
  component: Account,
});

function Account() {
  const { data: user } = useSuspenseQuery(sessionQuery);
  const queryClient = useQueryClient();
  const navigate = Route.useNavigate();
  const endSession = useServerFn(logout);
  const removeAccount = useServerFn(deleteAccount);

  const leave = async () => {
    await navigate({ to: "/", replace: true });
    queryClient.clear();
  };
  const signOut = async () => {
    try {
      await endSession();
      await leave();
    } catch (cause) {
      notify(errorMessage(cause, "No pudimos cerrar tu sesión."), "error");
    }
  };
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
      <Card className="grid gap-4">
        <SectionTitle>Apariencia</SectionTitle>
        <ThemePicker />
      </Card>
      <Card className="grid gap-4">
        <div>
          <SectionTitle>Sesión</SectionTitle>
          <p className="mt-1 break-words text-ink-soft">{user?.email}</p>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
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
        </div>
      </Card>
      <Link
        to="/privacy-policy"
        className="justify-self-center p-2.5 text-ink-soft hover:underline"
      >
        Política de privacidad
      </Link>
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
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Negocio" autoComplete="organization" />
          )}
        </form.AppField>
        <form.AppField name="owner">
          {(field) => <field.TextField label="Tu nombre" autoComplete="name" />}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton label="Guardar cambios" busyLabel="Guardando…" />
        </form.AppForm>
      </Form>
    </Card>
  );
}
