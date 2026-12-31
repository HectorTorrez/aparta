import { describeSubscription } from "@domain/billing";
import { validateProfile, validateProfileFields } from "@domain/validation";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BrandCard } from "@/features/brand/BrandCard";
import {
  ACCOUNT_FIELDS,
  ACCOUNT_HALF,
  ACCOUNT_LAYOUT,
  ACCOUNT_SESSION,
} from "@/features/panel/sharedClasses";
import { ThemePicker } from "@/features/theme/ThemePicker";
import { useLeavePanel, useSignOut } from "@/hooks/useSignOut";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { billingQuery, brandQuery } from "@/queries/billing";
import { useProfile, useSaveProfile } from "@/queries/profile";
import { sessionQuery } from "@/queries/session";
import { deleteAccount } from "@/server/auth.functions";

export const Route = createFileRoute("/_panel/cuenta")({
  head: () => ({ meta: [{ title: "Cuenta · Aparta" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.prefetchQuery(billingQuery),
      context.queryClient.prefetchQuery(brandQuery),
    ]),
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
    <div className={ACCOUNT_LAYOUT}>
      <PageHeader title="Cuenta" />
      <ProfileForm />
      <BrandCard />
      <SubscriptionCard />
      <Card className={ACCOUNT_HALF}>
        <CardHeader>
          <CardTitle>Apariencia</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemePicker />
        </CardContent>
      </Card>
      <Card className={ACCOUNT_SESSION}>
        <CardHeader className="lg:grow">
          <CardTitle>Sesión</CardTitle>
          <CardDescription className="text-base wrap-anywhere">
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
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 lg:justify-start">
        <ButtonLink
          to="/soporte"
          variant="link"
          className="text-muted-foreground lg:px-0"
        >
          Ayuda y soporte
        </ButtonLink>
        <ButtonLink
          to="/terminos"
          variant="link"
          className="text-muted-foreground lg:px-0"
        >
          Términos de servicio
        </ButtonLink>
        <ButtonLink
          to="/privacy-policy"
          variant="link"
          className="text-muted-foreground lg:px-0"
        >
          Política de privacidad
        </ButtonLink>
      </div>
    </div>
  );
}

function SubscriptionCard() {
  const billing = useQuery(billingQuery);
  if (billing.isError)
    return (
      <Card className={ACCOUNT_HALF}>
        <CardHeader>
          <CardTitle>Suscripción</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <p className="text-muted-foreground">
            No pudimos cargar tu suscripción.
          </p>
          <Button variant="secondary" onClick={() => void billing.refetch()}>
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  if (!billing.data)
    return (
      <Card className={ACCOUNT_HALF}>
        <CardHeader>
          <CardTitle>Suscripción</CardTitle>
        </CardHeader>
        <CardContent>
          <p role="status" className="text-muted-foreground">
            Cargando tu plan…
          </p>
        </CardContent>
      </Card>
    );
  const { type, detail } = describeSubscription(billing.data);
  return (
    <Card className={ACCOUNT_HALF}>
      <CardHeader>
        <CardTitle>Suscripción</CardTitle>
        {detail && (
          <CardDescription className="text-base">{detail}</CardDescription>
        )}
        <CardAction>
          <Badge variant="secondary">{type}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ButtonLink to="/pro" variant="secondary">
          Ver Aparta Pro
        </ButtonLink>
      </CardContent>
    </Card>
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
      <CardHeader>
        <CardTitle>Perfil</CardTitle>
      </CardHeader>
      <CardContent>
        <Form onSubmit={form.handleSubmit}>
          <div className={ACCOUNT_FIELDS}>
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
          </div>
          <div className="grid lg:justify-start">
            <form.AppForm>
              <form.SubmitButton
                label="Guardar cambios"
                busyLabel="Guardando…"
              />
            </form.AppForm>
          </div>
        </Form>
      </CardContent>
    </Card>
  );
}
