import { Btn, Field, Icon } from "@/components/ui";
import { balance, money, paid, Reservation } from "@/data";
import {
  PaymentHistory,
  PaymentSummary,
} from "@/features/reservations/PaymentSummary";
import { shareClientLink } from "@/services/clientLinks";
import { successFeedback } from "@/services/feedback";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { dateLabel, today } from "@/utils/dates";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const { store, setStore, setToast } = useStore();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const r = store.reservations.find((item) => item.id === reservationId);
  const product = store.products.find((item) => item.id === r?.productId);
  const shareReservation = (item: Reservation) =>
    shareClientLink(store, item, setToast);
  const addPayment = () => {
    const value = Number(amount);
    if (!r || !Number.isFinite(value) || value <= 0 || value > balance(r))
      return setError(
        "Ingresa un monto mayor a cero y menor o igual al saldo pendiente.",
      );
    setStore((prev) => ({
      ...prev,
      reservations: prev.reservations.map((item) =>
        item.id === r.id
          ? {
              ...item,
              payments: [
                ...item.payments,
                { id: `${Date.now()}`, amount: value, date: today() },
              ],
            }
          : item,
      ),
    }));
    successFeedback();
    setAmount("");
    setError("");
    setToast("Abono registrado. ¡Un paso más cerca!");
  };
  if (!r) return <Text style={s.body}>No encontramos este apartado.</Text>;
  return (
    <>
      <View style={s.detailProduct}>
        <Image source={{ uri: product?.image }} style={s.detailImage} />
        <View style={{ flex: 1 }}>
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
              width: `${Math.min(100, (paid(r) / r.total) * 100)}%`,
            },
          ]}
        />
      </View>
      {balance(r) > 0 ? (
        <>
          <Field
            label="Registrar un abono ($)"
            value={amount}
            set={setAmount}
            placeholder={`Pendiente: ${money(balance(r))}`}
            numeric
          />
          {error && <Text style={s.error}>{error}</Text>}
          <Btn label="Guardar abono" icon="checkmark" onPress={addPayment} />
        </>
      ) : (
        <View style={s.successBanner}>
          <Icon name="checkmark-circle" color={C.green} />
          <Text style={{ color: C.green, fontWeight: "600" }}>
            {r.delivered
              ? "Producto entregado. ¡Venta completada!"
              : "¡Apartado pagado por completo!"}
          </Text>
        </View>
      )}
      <PaymentHistory item={r} />
      <Btn
        label="Compartir apartado"
        secondary
        icon="link-outline"
        onPress={() => shareReservation(r)}
      />
      <Text style={s.smallLabel}>
        Comparte el saldo registrado. Si recibes otro abono, vuelve a
        compartirlo.
      </Text>
      {balance(r) === 0 && !r.delivered && (
        <Btn
          label="Marcar como entregado"
          secondary
          icon="bag-check-outline"
          onPress={() => {
            setStore((prev) => ({
              ...prev,
              reservations: prev.reservations.map((item) =>
                item.id === r.id ? { ...item, delivered: true } : item,
              ),
            }));
            successFeedback();
            setToast("Entrega registrada. ¡Otra venta completada!");
          }}
        />
      )}
    </>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  successBanner: {
    padding: 14,
    borderRadius: 9,
    backgroundColor: "#eff8f2",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
