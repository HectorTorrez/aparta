import { clientPayments } from "@domain/clientPayments";
import { findClientProfile } from "@domain/clients";
import { describeWalletCard } from "@domain/walletCard";
import { buildWhatsAppGreeting, whatsAppUrl } from "@domain/whatsapp";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, longDateLabel, today } from "@utils/dates";
import { firstName, money } from "@utils/format";
import { formatStoredPhone } from "@utils/phone";
import { ChevronLeft, MessageCircle, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, ButtonLink, Card, cx, EmptyState, ProductThumb, SectionTitle } from "@/components/ui";
import { ClientModal } from "@/features/clients/ClientModal";
import { useClients } from "@/queries/clients";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useReservations } from "@/queries/reservations";

const PAYMENT_LIMIT = 8;

export const Route = createFileRoute("/_panel/clientes/$key")({
  head: () => ({ meta: [{ title: "Cliente · Aparta" }] }),
  component: ClientDetail,
});

function ClientDetail() {
  const { key } = Route.useParams();
  const { name } = useProfile();
  const clients = useClients();
  const reservations = useReservations();
  const products = useProductIndex();
  const navigate = Route.useNavigate();
  const [editing, setEditing] = useState(false);
  const [allPayments, setAllPayments] = useState(false);
  const day = today();
  const profile = useMemo(
    () => findClientProfile(reservations, key, day, clients),
    [reservations, key, day, clients],
  );
  const payments = useMemo(
    () => (profile ? clientPayments(profile.reservations, products) : []),
    [profile, products],
  );

  if (!profile)
    return (
      <EmptyState title="No encontramos a este cliente">
        <ButtonLink to="/clientes">Ver clientes</ButtonLink>
      </EmptyState>
    );

  const chat = whatsAppUrl(
    profile.phone,
    buildWhatsAppGreeting(name, firstName(profile.name) || profile.name),
  );
  const shownPayments = allPayments ? payments : payments.slice(0, PAYMENT_LIMIT);

  return (
    <>
      <Link
        to="/clientes"
        className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1 font-medium text-ink-soft hover:text-ink"
      >
        <ChevronLeft size={18} aria-hidden /> Clientes
      </Link>
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight break-words">
          {profile.name}
        </h1>
        <p className="mt-1 text-ink-soft">
          {formatStoredPhone(profile.phone) || "Sin número"}
          {profile.since && ` · Desde el ${longDateLabel(profile.since)}`}
        </p>
        <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
          <div>
            <dt className="text-ink-soft">Debe</dt>
            <dd className="text-4xl font-bold tracking-tight tabular-nums">
              {money(profile.owed)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft">Ha pagado</dt>
            <dd className="text-4xl font-bold tracking-tight tabular-nums">
              {money(profile.paid)}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <ButtonLink
            to="/apartados/nuevo"
            search={{
              cliente: profile.name,
              telefono: profile.phone || undefined,
            }}
          >
            Nuevo apartado
          </ButtonLink>
          {chat && (
            <a
              href={chat}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wash px-4 text-[0.9375rem] font-semibold hover:bg-line"
            >
              <MessageCircle size={18} aria-hidden /> WhatsApp
            </a>
          )}
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={18} aria-hidden /> Editar
          </Button>
        </div>
      </Card>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        {profile.reservations.length > 0 && (
          <section>
            <SectionTitle>Apartados</SectionTitle>
            <ul className="mt-3 overflow-hidden rounded-2xl bg-surface">
              {profile.reservations.map((item) => {
                const product = products.get(item.productId);
                const view = describeWalletCard(item, product, day);
                return (
                  <li key={item.id} className="border-b border-line last:border-b-0">
                    <Link
                      to="/apartados/$id"
                      params={{ id: item.id }}
                      className="flex items-center gap-3 p-3 px-4 hover:bg-wash/50"
                    >
                      <ProductThumb src={product?.image} />
                      <span className="min-w-0 grow">
                        <span className="block truncate font-semibold">
                          {view.productName}
                        </span>
                        <span className={cx("text-sm", view.overdue ? "text-bad" : "text-ink-soft")}>
                          {view.overdue
                            ? `Venció el ${dateLabel(item.due)}`
                            : view.dueLabel || dateLabel(item.date)}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {view.owedLabel}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {payments.length > 0 && (
          <section>
            <SectionTitle>Abonos</SectionTitle>
            <ul className="mt-3 overflow-hidden rounded-2xl bg-surface">
              {shownPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{payment.productName}</p>
                    <p className="text-sm text-ink-soft">
                      {dateLabel(payment.date)}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">
                    {money(payment.amount)}
                  </p>
                </li>
              ))}
            </ul>
            {payments.length > shownPayments.length && (
              <Button
                variant="quiet"
                className="mt-2"
                onClick={() => setAllPayments(true)}
              >
                Ver los {payments.length} abonos
              </Button>
            )}
          </section>
        )}
      </div>
      {editing && (
        <ClientModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={(nextKey) => {
            setEditing(false);
            void navigate({ params: { key: nextKey }, replace: true });
          }}
        />
      )}
    </>
  );
}
