import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Btn, Icon } from "../components/ui";
import type { Snapshot } from "../domain/clientSnapshot";
import { balance } from "../domain/reservations";
import {
  PaymentSummary,
  PaymentHistory,
} from "../features/reservations/PaymentSummary";
import { C } from "../theme";
import { dateTimeLabel } from "../utils/dates";
import { money } from "../utils/format";
export function ClientView({
  publicView,
  onBack,
}: {
  publicView: Snapshot;
  onBack?: () => void;
}) {
  const { reservation, product, store, generated } = publicView;
  const remaining = balance(reservation);
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.receipt}>
          <View style={s.masthead}>
            <Text style={s.brand}>aparta</Text>
            <Text style={s.reference}>{reservation.id}</Text>
          </View>
          <View style={s.head}>
            <Text style={s.store}>{store}</Text>
            <Text style={s.title}>Tu apartado</Text>
            <Text style={s.client}>{reservation.client}</Text>
          </View>
          <View style={s.productRow}>
            {product.image ? (
              <Image source={{ uri: product.image }} style={s.image} />
            ) : (
              <View style={[s.image, s.centered]}>
                <Icon name="pricetag-outline" />
              </View>
            )}
            <View style={s.flex}>
              <Text style={s.product}>{product.name}</Text>
              <Text style={s.category}>{product.category}</Text>
            </View>
          </View>
          <View style={s.balanceBlock}>
            <Text style={s.label}>SALDO PENDIENTE</Text>
            <Text style={s.balance}>{money(remaining)}</Text>
            <Text style={s.status}>
              {reservation.delivered
                ? "Producto entregado"
                : remaining === 0
                  ? "Pagado por completo"
                  : "Apartado en curso"}
            </Text>
          </View>
          <PaymentSummary item={reservation} />
          <PaymentHistory item={reservation} />
          <Text style={s.disclaimer}>
            Saldo al {dateTimeLabel(generated)}. Si realizaste otro abono,
            solicita un enlace actualizado a tu vendedor.
          </Text>
        </View>
        {onBack && (
          <Btn label="Volver a mi negocio" secondary onPress={onBack} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { padding: 24, paddingVertical: 40, alignItems: "center", gap: 24 },
  receipt: {
    width: "100%",
    maxWidth: 480,
    padding: 24,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    gap: 28,
  },
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: C.dark,
    paddingBottom: 20,
  },
  brand: { fontSize: 23, fontWeight: "700", letterSpacing: -1, color: C.dark },
  reference: { fontSize: 11, letterSpacing: 1, color: C.secondary },
  head: { gap: 8 },
  store: { fontSize: 12, color: C.secondary },
  title: { fontSize: 30, fontWeight: "500", letterSpacing: -1, color: C.dark },
  client: { fontSize: 15, color: C.secondary },
  productRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  image: { width: 56, height: 66, borderRadius: 4, backgroundColor: C.wash },
  centered: { alignItems: "center", justifyContent: "center" },
  flex: { flex: 1, gap: 6 },
  product: { fontSize: 16, fontWeight: "500", color: C.dark },
  category: { fontSize: 12, color: C.secondary },
  balanceBlock: { gap: 10, paddingTop: 6 },
  label: { fontSize: 10, letterSpacing: 1.5, color: C.secondary },
  balance: {
    fontSize: 48,
    letterSpacing: -2,
    color: C.dark,
    fontWeight: "400",
    fontVariant: ["tabular-nums"],
  },
  status: { fontSize: 13, color: C.secondary },
  disclaimer: {
    fontSize: 12,
    lineHeight: 19,
    color: C.secondary,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: C.border,
    paddingTop: 20,
  },
});
