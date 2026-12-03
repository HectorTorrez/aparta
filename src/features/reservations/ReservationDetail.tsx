import { Btn, Field, Icon } from "@/components/ui";
import { balance, createPayment, progress } from "@/domain/reservations";
import { validatePayment } from "@/domain/validation";
import {
  PaymentHistory,
  PaymentSummary,
} from "@/features/reservations/PaymentSummary";
import { shareClientLink } from "@/services/clientLinks";
import { successFeedback } from "@/services/feedback";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, commonStyles } from "@/theme";
import { dateLabel, today } from "@/utils/dates";
import { money } from "@/utils/format";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const store = useStore();
  const products = useProductIndex();
  const actions = useStoreActions();
  const notify = useNotify();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const r = store.reservations.find((item) => item.id === reservationId);
  const product = r && products.get(r.productId);
  const addPayment = () => {
    if (!r) return;
    const result = validatePayment(amount, r);
    if (!result.ok) return setError(result.error);
    actions.recordPayment(
      r.id,
      createPayment(result.value, today(), Date.now()),
    );
    successFeedback();
    setAmount("");
    setError("");
    notify("Abono registrado.");
  };
  if (!r) return <Text style={s.body}>No encontramos este apartado.</Text>;
  const remaining = balance(r);
  return (
    <>
      <View style={s.detailProduct}>
        <Image source={{ uri: product?.image }} style={s.detailImage} />
        <View style={s.flex}>
          <Text style={s.sectionHeading}>{r.client}</Text>
          <Text style={s.body}>{product?.name}</Text>
          <Text style={s.smallLabel}>
            {r.id} · Entrega: {r.due ? dateLabel(r.due) : "Por coordinar"}
          </Text>
        </View>
      </View>
      <PaymentSummary item={r} />
      <View style={s.progress}>
        <View
          style={[
            s.progressFill,
            {
              width: `${progress(r) * 100}%`,
            },
          ]}
        />
      </View>
      {remaining > 0 ? (
        <>
          <Field
            label="Registrar un abono ($)"
            value={amount}
            set={setAmount}
            placeholder={`Pendiente: ${money(remaining)}`}
            numeric
          />
          {!!error && <Text style={s.error}>{error}</Text>}
          <Btn label="Guardar abono" icon="checkmark" onPress={addPayment} />
        </>
      ) : (
        <View style={s.successBanner}>
          <Icon name="checkmark-circle" color={C.green} />
          <Text style={s.successText}>
            {r.delivered ? "Producto entregado." : "Apartado pagado."}
          </Text>
        </View>
      )}
      <PaymentHistory item={r} />
      <Btn
        label="Compartir apartado"
        secondary
        icon="link-outline"
        onPress={() => void shareClientLink(store, r, notify)}
      />
      <Text style={s.smallLabel}>
        Comparte el saldo registrado. Si recibes otro abono, vuelve a
        compartirlo.
      </Text>
      {remaining === 0 && !r.delivered && (
        <Btn
          label="Marcar como entregado"
          secondary
          icon="bag-check-outline"
          onPress={() => {
            actions.markDelivered(r.id);
            successFeedback();
            notify("Entrega registrada.");
          }}
        />
      )}
    </>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  flex: { flex: 1 },
  successText: { color: C.green, fontWeight: "600" },
  successBanner: {
    padding: 14,
    borderRadius: 6,
    backgroundColor: "#E9EFE6",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
