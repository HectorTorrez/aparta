import { productImages } from "@domain/products";
import { describeReservationDetail } from "@domain/reservationDetail";
import { buildWhatsAppReminder, whatsAppUrl } from "@domain/whatsapp";
import { createFileRoute } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { MessageCircle, Share2 } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { ConfirmButton } from "@/components/ConfirmButton";
import { ButtonLink, ExternalButton } from "@/components/ButtonLink";
import {
  DetailRow,
  EmptyState,
  ProductThumb,
  ProgressBar,
} from "@/components/display";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DETAIL_COLUMNS } from "@/features/panel/sharedClasses";
import { usePanelActions } from "@/features/panel/panelActions";
import { PaymentHistory } from "@/features/reservations/PaymentHistory";
import { notify } from "@/lib/toast";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useCancelReservation, useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/apartados/$id")({
  head: ({ params }) => ({ meta: [{ title: `Apartado ${params.id} · Aparta` }] }),
  component: ReservationDetail,
});

function ReservationDetail() {
  const { id } = Route.useParams();
  const navigate = Route.useNavigate();
  const { name: storeName } = useProfile();
  const reservations = useReservations();
  const products = useProductIndex();
  const { open, deliver } = usePanelActions();
  const cancel = useCancelReservation();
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

  const cancelReservation = async () => {
    await cancel.mutateAsync(item.id);
    notify("Apartado cancelado.");
    await navigate({ to: "/apartados" });
  };

  return (
    <>
      <BackLink to="/apartados">Apartados</BackLink>
      <div className={DETAIL_COLUMNS}>
        <div className="grid gap-6">
          <Card>
            <CardContent>
              <div className="flex items-start gap-4">
                <div className="min-w-0 grow">
                  <h1 className="text-3xl font-bold tracking-tight break-words">
                    {item.client}
                  </h1>
                  <p className="mt-1 text-base text-muted-foreground">
                    {view.productName}
                  </p>
                </div>
                {view.overdue && (
                  <Badge variant="destructive">{view.statusLabel}</Badge>
                )}
              </div>
              <p className="mt-8 text-base text-muted-foreground">
                {view.amountCaption}
              </p>
              <p className="text-5xl font-bold tracking-tight tabular-nums">
                {view.amountLabel}
              </p>
              <ProgressBar ratio={view.progress} className="mt-5" />
              {view.paidLine && (
                <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                  {view.paidLine}
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                {view.primaryAction === "pay" && (
                  <Button onClick={() => open({ kind: "payment", id: item.id })}>
                    Registrar abono
                  </Button>
                )}
                {view.primaryAction === "deliver" && (
                  <Button onClick={() => deliver(item.id)}>
                    Marcar como entregado
                  </Button>
                )}
                {view.canMessage && reminder && (
                  <ExternalButton href={reminder} variant="secondary">
                    <MessageCircle aria-hidden /> Enviar saldo por WhatsApp
                  </ExternalButton>
                )}
                <Button
                  variant="secondary"
                  onClick={() => open({ kind: "share", id: item.id })}
                >
                  <Share2 aria-hidden /> Compartir
                </Button>
              </div>
            </CardContent>
          </Card>
          <PaymentHistory reservation={item} />
        </div>
        <div className="grid gap-6">
          <Card>
            <CardContent>
              <div className="mb-4 flex gap-2 overflow-x-auto">
                {(images.length > 0 ? images : [undefined]).map((image) => (
                  <ProductThumb
                    key={image ?? "vacia"}
                    src={image}
                    width={640}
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
            </CardContent>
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
    </>
  );
}
