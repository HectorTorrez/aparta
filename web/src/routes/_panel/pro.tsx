import { checkoutIdFrom, describeBilling, type BillingStatus } from "@domain/billing";
import { PRO_FEATURES, PRO_PRICING, type BillingCycle } from "@domain/plans";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button, Card, PageHeader, SectionTitle } from "@/components/ui";
import { BrandEditor } from "@/features/pro/BrandEditor";
import { FeatureList } from "@/features/pro/FeatureList";
import { MonthlyClosing } from "@/features/pro/MonthlyClosing";
import { PlanPrice } from "@/features/pro/PlanPrice";
import { errorMessage } from "@/lib/errors";
import { billingQuery, brandQuery, checkoutQuery, CONFIRM_ATTEMPTS, useCheckout, useStartTrial } from "@/queries/billing";
import { useStoreData } from "@/queries/store";

const PAID_FEATURES = PRO_FEATURES.filter((feature) => !feature.freeIncluded);

export const Route = createFileRoute("/_panel/pro")({
  validateSearch: (
    raw: Record<string, unknown>,
  ): { identificadorEnlaceComercio?: string } => ({
    identificadorEnlaceComercio:
      checkoutIdFrom(raw.identificadorEnlaceComercio as string | undefined) ??
      undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(billingQuery),
  head: () => ({ meta: [{ title: "Aparta Pro" }] }),
  component: Pro,
});

function Pro() {
  const { identificadorEnlaceComercio: checkoutId } = Route.useSearch();
  const { data: status } = useSuspenseQuery(billingQuery);
  const summary = describeBilling(status);
  const active = status.plan === "pro";
  return (
    <>
      <PageHeader title="Aparta Pro" />
      <div className="grid gap-6">
        {checkoutId && <PaymentNotice checkoutId={checkoutId} />}
        <Card className="grid gap-8 sm:p-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {summary.title}
            </h2>
            <p className="mt-2 mb-6 text-ink-soft">{summary.detail}</p>
            {!active && <FeatureList features={PAID_FEATURES} />}
          </div>
          <PurchasePanel status={status} />
        </Card>
        {active && <ProTools />}
      </div>
    </>
  );
}

function PaymentNotice({ checkoutId }: { checkoutId: string }) {
  const { data, error, isFetching, dataUpdatedAt, refetch } = useQuery(
    checkoutQuery(checkoutId),
  );
  const [startedAt] = useState(() => Date.now());
  const expired =
    !data?.paid &&
    dataUpdatedAt - startedAt >= (CONFIRM_ATTEMPTS - 1) * 3000 - 500;
  const message = data?.paid
    ? "Recibimos tu pago. Aparta Pro está activo."
    : error
      ? errorMessage(error, "No pudimos revisar tu pago. Intenta de nuevo.")
      : expired
        ? "Todavía no vemos un pago. Si te cobraron, vuelve a revisar en unos minutos."
        : "Estamos confirmando tu pago…";
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-wash p-5"
    >
      <p className="font-semibold">{message}</p>
      {(error || expired) && !data?.paid && (
        <Button disabled={isFetching} onClick={() => void refetch()}>
          Revisar pago
        </Button>
      )}
    </div>
  );
}

function PurchasePanel({ status }: { status: BillingStatus }) {
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const checkout = useCheckout();
  const trial = useStartTrial();
  const busy = checkout.isPending || trial.isPending;
  return (
    <div className="grid content-start gap-3">
      <PlanPrice cycle={cycle} onChange={setCycle} />
      {status.paymentsEnabled ? (
        <>
          <Button disabled={busy} onClick={() => checkout.mutate(cycle)}>
            {checkout.isPending
              ? "Abriendo pago…"
              : status.plan === "pro"
                ? "Agregar más tiempo"
                : "Pagar con tarjeta"}
          </Button>
          <p className="text-sm text-ink-soft">
            El pago se hace en la página de Wompi.
          </p>
        </>
      ) : (
        <p className="text-ink-soft">
          Los pagos no están disponibles por ahora. Intenta más tarde.
        </p>
      )}
      {status.trialAvailable && (
        <>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => trial.mutate()}
          >
            {trial.isPending
              ? "Activando…"
              : `Probar ${PRO_PRICING.trialDays} días gratis`}
          </Button>
          <p className="text-sm text-ink-soft">La prueba no pide tarjeta.</p>
        </>
      )}
    </div>
  );
}

function ProTools() {
  const { name } = useStoreData();
  const brand = useQuery(brandQuery);
  return (
    <>
      <Card className="grid gap-5 sm:p-8">
        <SectionTitle>Cierre del mes</SectionTitle>
        <MonthlyClosing />
      </Card>
      <Card className="grid gap-5 sm:p-8">
        <div>
          <SectionTitle>Marca en tus enlaces</SectionTitle>
          <p className="mt-1 text-ink-soft">
            Así ve tu cliente el enlace que le compartes desde un apartado.
          </p>
        </div>
        {brand.data ? (
          <BrandEditor storeName={name || "Tu tienda"} saved={brand.data} />
        ) : brand.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>No pudimos cargar tu marca.</p>
            <Button variant="secondary" onClick={() => void brand.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (
          <p role="status" className="text-ink-soft">
            Cargando tu marca…
          </p>
        )}
      </Card>
    </>
  );
}
