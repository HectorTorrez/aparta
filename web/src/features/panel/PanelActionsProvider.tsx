import { useHotkey } from "@tanstack/react-hotkeys";
import { useNavigate } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ClientModal } from "@/features/clients/ClientModal";
import { ProductModal } from "@/features/products/ProductModal";
import { PaymentModal } from "@/features/reservations/PaymentModal";
import { ShareModal } from "@/features/reservations/ShareModal";
import { notify } from "@/lib/toast";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useMarkDelivered, useReservations } from "@/queries/reservations";
import { CollectDialog } from "./CollectDialog";
import { CommandPalette } from "./CommandPalette";
import { PanelActionsContext, type PanelDialog } from "./panelActions";

export function PanelActionsProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<PanelDialog>();
  const { mutate } = useMarkDelivered();
  const deliver = useCallback(
    (id: string) =>
      mutate(
        { id, date: today() },
        { onSuccess: () => notify("Entrega registrada.") },
      ),
    [mutate],
  );
  const actions = useMemo(() => ({ open: setDialog, deliver }), [deliver]);
  useHotkey("Mod+K", () =>
    setDialog((current) => (current ? current : { kind: "search" })),
  );
  return (
    <PanelActionsContext value={actions}>
      {children}
      {dialog && (
        <ActiveDialog dialog={dialog} onClose={() => setDialog(undefined)} />
      )}
    </PanelActionsContext>
  );
}

function ActiveDialog({
  dialog,
  onClose,
}: {
  dialog: PanelDialog;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  switch (dialog.kind) {
    case "search":
      return <CommandPalette onClose={onClose} />;
    case "collect":
      return <CollectDialog onClose={onClose} />;
    case "client":
      return (
        <ClientModal
          onClose={onClose}
          onSaved={(key) => {
            onClose();
            void navigate({ to: "/clientes/$key", params: { key } });
          }}
        />
      );
    case "product":
      return <ProductDialog id={dialog.id} onClose={onClose} />;
    case "payment":
    case "share":
      return (
        <ReservationDialog kind={dialog.kind} id={dialog.id} onClose={onClose} />
      );
  }
}

function ProductDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const product = useProductIndex().get(id);
  return product ? <ProductModal product={product} onClose={onClose} /> : null;
}

function ReservationDialog({
  kind,
  id,
  onClose,
}: {
  kind: "payment" | "share";
  id: string;
  onClose: () => void;
}) {
  const { name } = useProfile();
  const reservation = useReservations().find((item) => item.id === id);
  const products = useProductIndex();
  if (!reservation) return null;
  if (kind === "payment")
    return <PaymentModal reservation={reservation} onClose={onClose} />;
  return (
    <ShareModal
      storeName={name}
      reservation={reservation}
      product={products.get(reservation.productId)}
      onClose={onClose}
    />
  );
}
