import { cn } from "cn";
import { suggestClients, summarizeClients } from "@domain/clients";
import { planDeposit } from "@domain/depositPlan";
import { stockLabel } from "@domain/products";
import { createReservation } from "@domain/store";
import {
  validateReservation,
  validateReservationFields,
} from "@domain/validation";
import { createFileRoute } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { money } from "@utils/format";
import { sanitizeDecimalInput } from "@utils/numbers";
import { formatStoredPhone } from "@utils/phone";
import { useMemo, useState } from "react";
import {
  fieldErrors,
  Form,
  revalidateAfterSubmit,
  useAppForm,
} from "@/components/form";
import { AmountMeter } from "@/components/AmountMeter";
import { BackLink } from "@/components/BackLink";
import { ButtonLink } from "@/components/ButtonLink";
import { EmptyState, PageHeader, ProductThumb } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProductPicker } from "@/features/reservations/ProductPicker";
import { notify } from "@/lib/toast";
import { useClients } from "@/queries/clients";
import { useProductIndex, useProducts } from "@/queries/products";
import { useCreateReservation, useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/apartados/nuevo")({
  validateSearch: (
    raw: Record<string, unknown>,
  ): { producto?: string; cliente?: string; telefono?: string } => ({
    producto: typeof raw.producto === "string" ? raw.producto : undefined,
    cliente: typeof raw.cliente === "string" ? raw.cliente : undefined,
    telefono: raw.telefono === undefined ? undefined : String(raw.telefono),
  }),
  head: () => ({ meta: [{ title: "Crear apartado · Aparta" }] }),
  component: NewReservation,
});

function NewReservation() {
  const list = useProducts();
  const clients = useClients();
  const reservations = useReservations();
  const products = useProductIndex();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const create = useCreateReservation();
  const [picking, setPicking] = useState(false);
  const day = today();
  const knownClients = useMemo(
    () => summarizeClients(reservations, clients),
    [reservations, clients],
  );

  const form = useAppForm({
    defaultValues: {
      client: search.cliente ?? "",
      phone: search.telefono ? `+${search.telefono}` : "",
      productId: search.producto ?? "",
      deposit: "",
      due: "",
    },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) =>
        fieldErrors(validateReservationFields(value, products, today())),
    },
    onSubmit: async ({ value }) => {
      const valid = validateReservation(value, products, today());
      if (!valid.ok) {
        notify(valid.error, "error");
        return;
      }
      const reservation = createReservation(
        valid.value,
        today(),
        Date.now(),
        new Set(reservations.map((item) => item.id)),
      );
      try {
        await create.mutateAsync(reservation);
      } catch {
        return;
      }
      notify("Apartado creado.");
      await navigate({
        to: "/apartados/$id",
        params: { id: reservation.id },
        replace: true,
      });
    },
  });

  if (!list.some((product) => product.stock > 0))
    return (
      <>
        <BackLink to="/apartados">Apartados</BackLink>
        <PageHeader title="Crear apartado" />
        <EmptyState
          title="No tienes productos disponibles"
          body="Agrega un producto para poder apartarlo."
        >
          <ButtonLink to="/productos/nuevo">Agregar producto</ButtonLink>
        </EmptyState>
      </>
    );

  return (
    <div className="mx-auto max-w-xl">
      <BackLink to="/apartados">Apartados</BackLink>
      <PageHeader title="Crear apartado" />
      <Card>
        <CardContent>
          <Form onSubmit={form.handleSubmit}>
            <form.AppField name="productId">
              {(field) => {
                const product = products.get(field.state.value);
                const [error] = field.state.meta.errors as (
                  string | undefined
                )[];
                return (
                  <div className="grid gap-1.5">
                    <p id="producto-etiqueta" className="text-sm font-semibold">
                      Producto
                    </p>
                    <Button
                      variant="outline"
                      aria-labelledby="producto-etiqueta producto-elegido"
                      aria-describedby={error ? "producto-error" : undefined}
                      onClick={() => setPicking(true)}
                      className={cn(
                        "h-auto min-h-16 w-full justify-start gap-3 p-2.5 pr-4 text-left text-base whitespace-normal",
                        error ? "border-destructive" : "border-input",
                      )}
                    >
                      <ProductThumb src={product?.image} />
                      <span id="producto-elegido" className="min-w-0 grow">
                        <span className="block truncate font-semibold">
                          {product?.name ?? "Elegir producto"}
                        </span>
                        {product && (
                          <span className="text-sm font-normal text-muted-foreground">
                            {stockLabel(product.stock)}
                          </span>
                        )}
                      </span>
                      {product && (
                        <span className="tabular-nums">
                          {money(product.price)}
                        </span>
                      )}
                    </Button>
                    {error && (
                      <p
                        id="producto-error"
                        className="text-sm text-destructive"
                      >
                        {error}
                      </p>
                    )}
                    {picking && (
                      <ProductPicker
                        products={list}
                        onClose={() => setPicking(false)}
                        onPick={(picked) => {
                          field.handleChange(picked.id);
                          setPicking(false);
                        }}
                      />
                    )}
                  </div>
                );
              }}
            </form.AppField>
            <form.AppField name="client">
              {(field) => (
                <field.TextField
                  label="Nombre del cliente"
                  autoComplete="off"
                  placeholder="María López"
                />
              )}
            </form.AppField>
            <form.Subscribe selector={(state) => state.values}>
              {({ client, phone }) => {
                const suggestions = suggestClients(knownClients, client).filter(
                  (item) => `+${item.phone}` !== phone,
                );
                return (
                  suggestions.length > 0 && (
                    <div className="-mt-3 flex flex-wrap gap-2">
                      {suggestions.map((item) => (
                        <Button
                          key={item.key}
                          variant="secondary"
                          onClick={() => {
                            form.setFieldValue("client", item.name);
                            form.setFieldValue(
                              "phone",
                              item.phone ? `+${item.phone}` : "",
                            );
                          }}
                        >
                          {item.name}
                          {item.phone && (
                            <span className="font-normal text-muted-foreground">
                              {formatStoredPhone(item.phone)}
                            </span>
                          )}
                        </Button>
                      ))}
                    </div>
                  )
                );
              }}
            </form.Subscribe>
            <form.AppField name="phone">
              {(field) => <field.PhoneField label="WhatsApp" optional />}
            </form.AppField>
            <form.Subscribe
              selector={(state) => ({
                productId: state.values.productId,
                deposit: state.values.deposit,
              })}
            >
              {({ productId, deposit }) => {
                const product = products.get(productId);
                const plan = product && planDeposit(product.price, deposit);
                return (
                  <div className="grid gap-2">
                    <form.AppField name="deposit">
                      {(field) => (
                        <field.TextField
                          label="Anticipo de hoy"
                          optional
                          inputMode="decimal"
                          autoComplete="off"
                          placeholder="0.00"
                          clean={sanitizeDecimalInput}
                          hint={plan?.footer}
                          liveError={
                            plan?.check.status === "over"
                              ? plan.footer
                              : undefined
                          }
                        />
                      )}
                    </form.AppField>
                    {plan && <AmountMeter check={plan.check} />}
                    {plan && (
                      <div className="flex flex-wrap gap-2">
                        {plan.choices.map((choice) => (
                          <Button
                            key={choice.label}
                            variant="secondary"
                            onClick={() =>
                              form.setFieldValue("deposit", choice.input)
                            }
                          >
                            {choice.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }}
            </form.Subscribe>
            <form.AppField name="due">
              {(field) => (
                <field.TextField
                  label="Fecha de entrega"
                  optional
                  type="date"
                  min={day}
                />
              )}
            </form.AppField>
            <form.AppForm>
              <form.SubmitButton
                label="Crear apartado"
                busyLabel="Guardando…"
              />
            </form.AppForm>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
