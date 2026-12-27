import { getOverview } from "@domain/overview";
import { balance } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { buildWhatsAppReminder, whatsAppUrl } from "@domain/whatsapp";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, longDateLabel, today } from "@utils/dates";
import { money } from "@utils/format";
import { Check, Circle } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Button, ButtonLink, Card, cx, MoneyAmount, PageHeader, ProductThumb, SectionTitle } from "@/components/ui";
import { notify } from "@/lib/toast";
import { useProductIndex, useProducts } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useMarkDelivered, useReservations } from "@/queries/reservations";

const SECTION_LIMIT = 5;

export const Route = createFileRoute("/_panel/resumen")({
  head: () => ({ meta: [{ title: "Resumen · Aparta" }] }),
  component: Summary,
});

function Summary() {
  const { name } = useProfile();
  const reservations = useReservations();
  const catalog = useProducts();
  const products = useProductIndex();
  const deliver = useMarkDelivered();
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
  const markDelivered = (id: string) =>
    deliver.mutate(
      { id, date: day },
      { onSuccess: () => notify("Entrega registrada.") },
    );

  return (
    <>
      <PageHeader title="Resumen" />
      <div className="grid gap-8">
        <Link
          to="/apartados"
          search={{ filtro: "En curso" }}
          className="block rounded-2xl bg-surface p-6 transition-shadow hover:shadow-md sm:p-8"
        >
          <p className="font-medium text-ink-soft">Por cobrar</p>
          <MoneyAmount
            value={overview.pending}
            className="mt-1 block text-5xl sm:text-6xl"
          />
          {overview.todayCollected > 0 && (
            <p className="mt-3 font-medium text-good">
              Hoy cobraste {money(overview.todayCollected)}
            </p>
          )}
        </Link>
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
                <ActionRow key={item.id} item={item} image={image} detail={product}>
                  <Button
                    variant="secondary"
                    onClick={() => markDelivered(item.id)}
                  >
                    Entregar
                  </Button>
                </ActionRow>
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
              const reminder = whatsAppUrl(
                item.phone,
                buildWhatsAppReminder(
                  name,
                  item,
                  products.get(item.productId),
                ),
              );
              return (
                <ActionRow
                  key={item.id}
                  item={item}
                  image={describe(item).image}
                  detail={`Debe ${money(balance(item))} desde el ${dateLabel(item.due)}`}
                  alert
                >
                  {reminder && (
                    <ReminderLink href={reminder} client={item.client} />
                  )}
                </ActionRow>
              );
            })}
          </ActionSection>
          <ActionSection title="Próximas entregas" total={overview.nextDeliveries.length}>
            {overview.nextDeliveries.map((item) => (
              <ActionRow
                key={item.id}
                item={item}
                image={describe(item).image}
                detail={longDateLabel(item.due)}
              >
                <ButtonLink
                  to="/apartados/$id"
                  params={{ id: item.id }}
                  search={{ abonar: true }}
                  variant="secondary"
                >
                  Abonar
                </ButtonLink>
              </ActionRow>
            ))}
          </ActionSection>
        </div>
      </div>
    </>
  );
}

function ReminderLink({ href, client }: { href: string; client: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Recordar a ${client} por WhatsApp`}
      className="inline-flex min-h-11 items-center rounded-xl bg-wash px-4 text-[0.9375rem] font-semibold hover:bg-line"
    >
      Recordar
    </a>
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
      <ul className="overflow-hidden rounded-2xl bg-surface">{children}</ul>
    </section>
  );
}

function ActionRow({
  item,
  image,
  detail,
  alert,
  children,
}: {
  item: Reservation;
  image?: string;
  detail: string;
  alert?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-line p-3 pl-4 last:border-b-0">
      <Link
        to="/apartados/$id"
        params={{ id: item.id }}
        className="flex min-w-0 grow items-center gap-3 rounded-lg"
      >
        <ProductThumb src={image} />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{item.client}</span>
          <span
            className={cx(
              "block text-sm",
              alert ? "text-bad" : "text-ink-soft",
            )}
          >
            {detail}
          </span>
        </span>
      </Link>
      {children}
    </li>
  );
}

function FirstSteps({ hasProducts }: { hasProducts: boolean }) {
  const steps = [
    { title: "Agrega un producto", done: hasProducts },
    { title: "Crea un apartado", done: false },
  ];
  return (
    <Card className="mx-auto mt-6 max-w-md sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight">
        Crea tu primer apartado
      </h1>
      <p className="mt-2 text-ink-soft">
        Aquí verás cuánto te deben y qué tienes que entregar.
      </p>
      <ol className="my-6 grid gap-3">
        {steps.map((step) => (
          <li key={step.title} className="flex items-center gap-3 font-medium">
            {step.done ? (
              <Check size={22} className="text-good" aria-label="Listo" />
            ) : (
              <Circle size={22} className="text-ink-muted" aria-label="Pendiente" />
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
    </Card>
  );
}
