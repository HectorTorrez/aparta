import { cn } from "cn";
import { clientPayments } from "@domain/clientPayments";
import { findClientProfile } from "@domain/clients";
import { describeWalletCard } from "@domain/walletCard";
import { buildWhatsAppGreeting, whatsAppUrl } from "@domain/whatsapp";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, today } from "@utils/dates";
import { firstName, money } from "@utils/format";
import { formatStoredPhone } from "@utils/phone";
import { ChevronRight, MessageCircle, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { ButtonLink, ExternalButton } from "@/components/ButtonLink";
import { EmptyState, ProductThumb, SectionTitle } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ClientModal } from "@/features/clients/ClientModal";
import { RowGroup } from "@/components/RowGroup";
import { useClients } from "@/queries/clients";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useReservations } from "@/queries/reservations";

const PAYMENT_LIMIT = 8;

export const Route = createFileRoute("/_panel/clientes/$key")({
  head: () => ({ meta: [{ title: "Cliente · Aparta" }] }),
  component: ClientDetail,
});

function RowChevron() {
  return (
    <ChevronRight
      size={16}
      aria-hidden
      className="shrink-0 text-muted-foreground"
    />
  );
}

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
  const shownPayments = allPayments
    ? payments
    : payments.slice(0, PAYMENT_LIMIT);

  return (
    <>
      <BackLink to="/clientes">Clientes</BackLink>
      <Card>
        <CardContent>
          <h1 className="text-3xl font-bold tracking-tight break-words">
            {profile.name}
          </h1>
          <p className="mt-1 text-base text-muted-foreground">
            {formatStoredPhone(profile.phone) || "Sin número"}
          </p>
          {profile.reservations.length > 0 && (
            <div className="mt-6">
              <p className="text-base text-muted-foreground">
                {profile.owed > 0 ? "Debe" : "Ha pagado"}
              </p>
              <p className="text-5xl font-bold tracking-tight tabular-nums">
                {money(profile.owed > 0 ? profile.owed : profile.paid)}
              </p>
              {profile.owed > 0 && (
                <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                  Ha pagado {money(profile.paid)}
                </p>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink
              to="/apartados/nuevo"
              search={{
                cliente: profile.name,
                telefono: profile.phone || undefined,
              }}
            >
              Crear apartado
            </ButtonLink>
            {chat && (
              <ExternalButton href={chat} variant="secondary">
                <MessageCircle aria-hidden /> Abrir WhatsApp
              </ExternalButton>
            )}
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> Editar
            </Button>
          </div>
        </CardContent>
      </Card>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        {profile.reservations.length > 0 && (
          <section>
            <SectionTitle>Apartados</SectionTitle>
            <RowGroup className="mt-3">
              {profile.reservations.map((item) => {
                const product = products.get(item.productId);
                const view = describeWalletCard(item, product, day);
                return (
                  <div role="listitem" key={item.id}>
                    <Link
                      to="/apartados/$id"
                      params={{ id: item.id }}
                      className="flex items-center gap-3 p-3 px-4 hover:bg-muted/50"
                    >
                      <ProductThumb src={product?.image} />
                      <span className="min-w-0 grow">
                        <span className="block truncate font-semibold">
                          {view.productName}
                        </span>
                        <span
                          className={cn(
                            "text-sm",
                            view.overdue
                              ? "text-destructive"
                              : "text-muted-foreground",
                          )}
                        >
                          {view.overdue
                            ? `Venció el ${dateLabel(item.due)}`
                            : view.dueLabel || dateLabel(item.date)}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {view.owedLabel}
                      </span>
                      <RowChevron />
                    </Link>
                  </div>
                );
              })}
            </RowGroup>
          </section>
        )}
        {payments.length > 0 && (
          <section>
            <SectionTitle>Abonos</SectionTitle>
            <RowGroup className="mt-3">
              {shownPayments.map((payment) => (
                <div role="listitem" key={payment.id}>
                  <Link
                    to="/apartados/$id"
                    params={{ id: payment.reservationId }}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
                  >
                    <span className="min-w-0 grow">
                      <span className="block truncate font-medium">
                        {payment.productName}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {dateLabel(payment.date)}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {money(payment.amount)}
                    </span>
                    <RowChevron />
                  </Link>
                </div>
              ))}
            </RowGroup>
            {payments.length > shownPayments.length && (
              <Button
                variant="ghost"
                className="mt-2"
                onClick={() => setAllPayments(true)}
              >
                Ver todos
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
