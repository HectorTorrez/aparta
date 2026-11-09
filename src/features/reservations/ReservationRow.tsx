import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "../../components/ui";
import { Product, Reservation, balance, money, paid, status } from "../../data";
import { C } from "../../theme";
export function ReservationRow({
  item,
  product,
  onSelect,
}: {
  item: Reservation;
  product?: Product;
  onSelect: (id: string) => void;
}) {
  const remaining = balance(item);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.client}. ${status(item)}. Saldo ${money(remaining)}`}
      onPress={() => onSelect(item.id)}
      style={({ pressed }) => [s.card, pressed && s.pressed]}
    >
      <View style={s.top}>
        <Image source={{ uri: product?.image }} style={s.image} />
        <View style={s.flex}>
          <Text numberOfLines={1} style={s.name}>
            {item.client}
          </Text>
          <Text numberOfLines={1} style={s.product}>
            {product?.name || "Producto no disponible"}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color="#b6b1c0" />
      </View>
      <View style={s.amounts}>
        <View>
          <Text style={s.caption}>Abonado</Text>
          <Text style={s.paid}>
            {money(paid(item))}
            <Text style={s.total}> / {money(item.total)}</Text>
          </Text>
        </View>
        <View style={s.right}>
          <Text style={s.caption}>
            {remaining > 0 ? "Por pagar" : status(item)}
          </Text>
          <Text style={[s.balance, remaining === 0 && s.completed]}>
            {money(remaining)}
          </Text>
        </View>
      </View>
      <View style={s.track}>
        <View
          style={[
            s.fill,
            {
              width: `${Math.min(100, (paid(item) / item.total) * 100)}%`,
              backgroundColor: remaining === 0 ? C.green : C.purple,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: { padding: 18, borderRadius: 20, backgroundColor: "#fff", gap: 18 },
  pressed: { opacity: 0.65 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  image: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#eeeaf4",
  },
  flex: { flex: 1, gap: 5 },
  name: { fontSize: 17, fontWeight: "600", color: C.dark },
  product: { fontSize: 14, color: "#81798c" },
  amounts: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  caption: { fontSize: 12, color: "#81798c", marginBottom: 5 },
  paid: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  total: { fontSize: 13, color: "#8e8799", fontWeight: "400" },
  right: { alignItems: "flex-end" },
  balance: {
    fontSize: 19,
    fontWeight: "600",
    color: C.purple,
    fontVariant: ["tabular-nums"],
  },
  completed: { color: C.green },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#f0edf6",
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 2 },
});
