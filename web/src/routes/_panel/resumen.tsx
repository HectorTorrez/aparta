import { cn } from "cn";
import { expiringProNotice } from "@domain/billing";
import { getOverview } from "@domain/overview";
import { balance } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, longDateLabel, today } from "@utils/dates";
import { money } from "@utils/format";
import { Check, Circle, HandCoins, Plus } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { ButtonLink } from "@/components/ButtonLink";
import {
  PageHeader,
  ProductThumb,
  SectionTitle,
} from "@/components/display";
import { Alert, AlertAction, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RowGroup } from "@/components/RowGroup";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { usePanelActions } from "@/features/panel/panelActions";
import { SummaryCards } from "@/features/panel/SummaryCards";
import {
  ReminderButton,
  ReservationActions,
} from "@/features/reservations/ReservationActions";
import { billingQuery } from "@/queries/billing";
import { useProductIndex, useProducts } from "@/queries/products";
import { useReservations } from "@/queries/reservations";

const SECTION_LIMIT = 5;

export const Route = createFileRoute("/_panel/resumen")({
  head: () => ({ meta: [{ title: "Resumen · Aparta" }] }),
  component: Summary,
});

function Summary() {
  const reservations = useReservations();
  const catalog = useProducts();
  const products = useProductIndex();
  const { open } = usePanelActions();
  const day = today();
  const overview = useMemo(
    () => getOverview({ reservations }, day),
    [reservations, day],
  );

  if (reservations.length === 0)
    return <FirstSteps hasProducts={catalog.length > 0} />;

  const describe = (item: Reservation) => ({
    item,
    image: products.get(item.productId)?.image,
    product: products.get(item.productId)?.name ?? "Producto no disponible",
  });

  return (
    <>
      <PageHeader title="Resumen">
        <Button
          variant="secondary"
          onClick={() => open({ kind: "collect" })}
        >
          <HandCoins aria-hidden /> Registrar abono
        </Button>
        <ButtonLink to="/apartados/nuevo">
          <Plus aria-hidden /> Crear apartado
        </ButtonLink>
      </PageHeader>
      <div className="grid gap-8">
        <ProExpiryBanner />
        <SummaryCards overview={overview} />
        <div className="grid items-start gap-8 xl:grid-cols-2">
          <ActionSection
            title="Para entregar"
            total={overview.ready.length}
            seeAll={
              <Link to="/apartados" search={{ filtro: "Pagados" }}>
                Ver todo
              </Link>
            }
          >
            {overview.ready.slice(0, SECTION_LIMIT).map((item) => {
              const { image, product } = describe(item);
              return (
                <ActionRow
                  key={item.id}
                  item={item}
                  image={image}
                  detail={product}
                />
              );
            })}
          </ActionSection>
          <ActionSection
            title="Cobros vencidos"
            total={overview.overdue.length}
            seeAll={
              <Link to="/apartados" search={{ filtro: "En curso" }}>
                Ver todo
              </Link>
            }
          >
            {overview.overdue.slice(0, SECTION_LIMIT).map((item) => {
              return (
                <ActionRow
                  key={item.id}
                  item={item}
                  image={describe(item).image}
                  detail={`Debe ${money(balance(item))} desde el ${dateLabel(item.due)}`}
                  alert
                />
              );
            })}
          </ActionSection>
          <ActionSection
            title="Próximas entregas"
            total={overview.nextDeliveries.length}
          >
            {overview.nextDeliveries.map((item) => (
              <ActionRow
                key={item.id}
                item={item}
                image={describe(item).image}
                detail={longDateLabel(item.due)}
              />
            ))}
          </ActionSection>
        </div>
      </div>
    </>
  );
}

function ActionSection({
  title,
  total,
  seeAll,
  children,
}: {
  title: string;
  total: number;
  seeAll?: ReactNode;
  children: ReactNode;
}) {
  if (total === 0) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <SectionTitle>{title}</SectionTitle>
        {total > SECTION_LIMIT && (
          <span className="text-[0.9375rem] font-semibold hover:underline">
            {seeAll}
          </span>
        )}
      </div>
      <RowGroup>{children}</RowGroup>
    </section>
  );
}

function ActionRow({
  item,
  image,
  detail,
  alert,
}: {
  item: Reservation;
  image?: string;
  detail: string;
  alert?: boolean;
}) {
  return (
    <Item role="listitem" className="flex-nowrap rounded-none">
      <Link
        to="/apartados/$id"
        params={{ id: item.id }}
        className="flex min-w-0 grow items-center gap-3 rounded-lg"
      >
        <ItemMedia>
          <ProductThumb src={image} />
        </ItemMedia>
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="block max-w-full truncate">
            {item.client}
          </ItemTitle>
          <ItemDescription className={cn(alert && "text-destructive")}>
            {detail}
          </ItemDescription>
        </ItemContent>
      </Link>
      <ItemActions>
        {alert && <ReminderButton reservation={item} />}
        <ReservationActions reservation={item} />
      </ItemActions>
    </Item>
  );
}

function ProExpiryBanner() {
  const { data: status } = useQuery(billingQuery);
  const message = status ? expiringProNotice(status) : null;
  if (!message) return null;
  return (
    <Alert className="flex flex-wrap items-center gap-3">
      <AlertTitle className="mr-auto text-sm font-medium">{message}</AlertTitle>
      <AlertAction className="static">
        <ButtonLink to="/pro" size="sm" variant="secondary">
          Ver Aparta Pro
        </ButtonLink>
      </AlertAction>
    </Alert>
  );
}

function FirstSteps({ hasProducts }: { hasProducts: boolean }) {
  const steps = [
    { title: "Agrega un producto", done: hasProducts },
    { title: "Crea un apartado", done: false },
    { title: "Personaliza tu marca para los enlaces", done: false },
  ];
  return (
    <Card className="mx-auto mt-6 max-w-md">
      <CardContent className="text-base">
        <h1 className="text-2xl font-bold tracking-tight">
          Crea tu primer apartado
        </h1>
        <p className="mt-2 text-muted-foreground">
          Aquí verás cuánto te deben y qué tienes que entregar.
        </p>
        <ol className="my-6 grid gap-3">
          {steps.map((step) => (
            <li
              key={step.title}
              className="flex items-center gap-3 font-medium"
            >
              {step.done ? (
                <Check size={22} className="text-success" aria-label="Listo" />
              ) : (
                <Circle
                  size={22}
                  className="text-muted-foreground"
                  aria-label="Pendiente"
                />
              )}
              {step.title}
            </li>
          ))}
        </ol>
        {hasProducts ? (
          <ButtonLink to="/apartados/nuevo" className="w-full">
            Crear apartado
          </ButtonLink>
        ) : (
          <ButtonLink to="/productos/nuevo" className="w-full">
            Agregar producto
          </ButtonLink>
        )}
      </CardContent>
    </Card>
  );
}
