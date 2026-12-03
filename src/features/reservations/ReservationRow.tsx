import { memo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { balance, paid, status } from "../../domain/reservations";
import type { Product, Reservation } from "../../domain/types";
import { money } from "../../utils/format";
import { Icon } from "../../components/ui";
import { C } from "../../theme";
export const ReservationRow = memo(function ReservationRow({
  item,
  product,
  onSelect,
}: {
  item: Reservation;
  product?: Product;
  onSelect: (id: string) => void;
}) {
  const remaining = balance(item);
  const label = status(item);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.client}. ${label}. Saldo ${money(remaining)}`}
      onPress={() => onSelect(item.id)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <Image source={{ uri: product?.image }} style={s.image} />
      <View style={s.info}>
        <Text numberOfLines={1} style={s.name}>
          {item.client}
        </Text>
        <Text numberOfLines={1} style={s.product}>
          {product?.name || "Producto no disponible"}
        </Text>
        <Text style={s.caption}>
          {money(paid(item))} de {money(item.total)} abonados
        </Text>
      </View>
      <View style={s.amount}>
        <Text style={[s.balance, remaining === 0 && s.completed]}>
          {money(remaining)}
        </Text>
        <Text style={s.caption}>
          {remaining > 0 ? "pendiente" : label.toLowerCase()}
        </Text>
      </View>
      <Icon name="chevron-forward" size={14} color={C.muted} />
    </Pressable>
  );
});
const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  pressed: { opacity: 0.55 },
  image: { width: 46, height: 54, borderRadius: 4, backgroundColor: C.wash },
  info: { flex: 1, gap: 5 },
  name: { fontSize: 16, fontWeight: "600", color: C.dark },
  product: { fontSize: 13, color: C.secondary },
  caption: { fontSize: 11, color: C.secondary, lineHeight: 16 },
  amount: { alignItems: "flex-end", gap: 5 },
  balance: {
    fontSize: 18,
    fontWeight: "500",
    color: C.dark,
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.5,
  },
  completed: { color: C.green },
});
