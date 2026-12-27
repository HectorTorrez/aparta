import { productImages } from "@domain/products";
import { describeReservationDetail } from "@domain/reservationDetail";
import { buildWhatsAppReminder, whatsAppUrl } from "@domain/whatsapp";
import { createFileRoute, Link } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { ChevronLeft, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Button, ButtonLink, Card, DetailRow, EmptyState, ProductThumb, ProgressBar } from "@/components/ui";
import { PaymentHistory } from "@/features/reservations/PaymentHistory";
import { PaymentModal } from "@/features/reservations/PaymentModal";
import { ShareModal } from "@/features/reservations/ShareModal";
import { notify } from "@/lib/toast";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useCancelReservation, useMarkDelivered, useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/apartados/$id")({
  validateSearch: (raw: Record<string, unknown>): { abonar?: true } => ({
    abonar: raw.abonar === true ? true : undefined,
  }),
  head: ({ params }) => ({ meta: [{ title: `${params.id} · Aparta` }] }),
  component: ReservationDetail,
});

function ReservationDetail() {
  const { id } = Route.useParams();
  const { abonar } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { name: storeName } = useProfile();
  const reservations = useReservations();
  const products = useProductIndex();
  const deliver = useMarkDelivered();
  const cancel = useCancelReservation();
  const [sharing, setSharing] = useState(false);
  const item = reservations.find((reservation) => reservation.id === id);

  if (!item)
    return (
      <EmptyState title="No encontramos este apartado">
        <ButtonLink to="/apartados">Ver apartados</ButtonLink>
      </EmptyState>
    );

  const day = today();
  const product = products.get(item.productId);
  const view = describeReservationDetail(item, product, day);
  const images = productImages(product);
  const reminder = whatsAppUrl(
    item.phone,
    buildWhatsAppReminder(storeName, item, product),
  );
  const setPaying = (open: boolean) =>
    void navigate({ search: { abonar: open || undefined }, replace: true });

  const cancelReservation = async () => {
    await cancel.mutateAsync(item.id);
    notify("Apartado cancelado.");
    await navigate({ to: "/apartados" });
  };

  return (
    <>
      <Link
        to="/apartados"
        className="mb-3 -ml-1 inline-flex min-h-11 items-center gap-1 font-medium text-ink-soft hover:text-ink"
      >
        <ChevronLeft size={18} aria-hidden /> Apartados
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid gap-6">
          <Card className="sm:p-8">
            <div className="flex items-start gap-4">
              <div className="min-w-0 grow">
                <h1 className="text-3xl font-bold tracking-tight break-words">
                  {item.client}
                </h1>
                <p className="mt-1 text-ink-soft">{view.productName}</p>
              </div>
              {view.overdue && (
                <span className="rounded-full bg-bad-soft px-3 py-1 text-sm font-semibold text-bad">
                  {view.statusLabel}
                </span>
              )}
            </div>
            <p className="mt-8 text-ink-soft">{view.amountCaption}</p>
            <p className="text-5xl font-bold tracking-tight tabular-nums">
              {view.amountLabel}
            </p>
            <ProgressBar ratio={view.progress} className="mt-5" />
            {view.paidLine && (
              <p className="mt-2 text-sm text-ink-soft tabular-nums">
                {view.paidLine}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              {view.primaryAction === "pay" && (
                <Button onClick={() => setPaying(true)}>Registrar abono</Button>
              )}
              {view.primaryAction === "deliver" && (
                <Button
                  disabled={deliver.isPending}
                  onClick={() =>
                    deliver.mutate(
                      { id: item.id, date: day },
                      { onSuccess: () => notify("Entrega registrada.") },
                    )
                  }
                >
                  Marcar como entregado
                </Button>
              )}
              {view.canMessage && reminder && (
                <a
                  href={reminder}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wash px-4 text-[0.9375rem] font-semibold hover:bg-line"
                >
                  <MessageCircle size={18} aria-hidden /> WhatsApp
                </a>
              )}
              <Button variant="secondary" onClick={() => setSharing(true)}>
                <Share2 size={18} aria-hidden /> Compartir
              </Button>
            </div>
          </Card>
          <PaymentHistory reservation={item} />
        </div>
        <div className="grid gap-6">
          <Card>
            <div className="mb-4 flex gap-2 overflow-x-auto">
              {(images.length > 0 ? images : [undefined]).map((image) => (
                <ProductThumb
                  key={image ?? "vacia"}
                  src={image}
                  className={
                    images.length > 1
                      ? "aspect-square w-4/5 rounded-xl"
                      : "aspect-square w-full rounded-xl"
                  }
                />
              ))}
            </div>
            <dl>
              <DetailRow label="Entrega">{view.deliveryLabel}</DetailRow>
              <DetailRow label="WhatsApp">{view.phoneLabel}</DetailRow>
              <DetailRow label="Folio">{item.id}</DetailRow>
            </dl>
          </Card>
          <ConfirmButton
            label="Cancelar apartado"
            title="¿Cancelar apartado?"
            body={
              item.delivered
                ? "Este apartado se eliminará del historial."
                : "Se eliminará este apartado y el producto volverá a estar disponible."
            }
            confirmLabel="Cancelar apartado"
            onConfirm={cancelReservation}
          />
        </div>
      </div>
      {abonar && view.primaryAction === "pay" && (
        <PaymentModal reservation={item} onClose={() => setPaying(false)} />
      )}
      {sharing && (
        <ShareModal
          storeName={storeName}
          reservation={item}
          product={product}
          onClose={() => setSharing(false)}
        />
      )}
    </>
  );
}
