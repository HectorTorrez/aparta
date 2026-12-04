import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  Icon,
  PressableScale,
  ProductImage,
  StatusPill,
} from "../../components/ui";
import {
  balance,
  isOverdue,
  paid,
  progress,
  status,
} from "../../domain/reservations";
import type { Product, Reservation } from "../../domain/types";
import { C, cardElevation } from "../../theme";
import { dateLabel, today } from "../../utils/dates";
import { money } from "../../utils/format";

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
  const paidTotal = paid(item);
  const ratio = progress(item);
  const overdue = isOverdue(item, today());
  const label = overdue ? "Vencido" : status(item);
  const tone = item.delivered
    ? "neutral"
    : remaining === 0
      ? "green"
      : "accent";
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${item.client}. ${label}. Saldo ${money(remaining)}`}
      onPress={() => onSelect(item.id)}
      scale={0.985}
      style={s.card}
    >
      <ProductImage uri={product?.image} style={s.image} />
      <View style={s.info}>
        <View style={s.topRow}>
          <Text numberOfLines={2} style={s.name}>
            {item.client}
          </Text>
          <StatusPill label={label} tone={tone} />
        </View>
        <Text numberOfLines={1} style={s.product}>
          {product?.name || "Producto no disponible"}
        </Text>
        <View style={s.progressTrack}>
          <View
            style={[
              s.progressFill,
              {
                width: `${ratio * 100}%`,
                backgroundColor: remaining === 0 ? C.green : C.accent,
              },
            ]}
          />
        </View>
        <View style={s.bottomRow}>
          <Text numberOfLines={2} style={s.caption}>
            {money(paidTotal)} / {money(item.total)}
            {item.due ? ` · ${dateLabel(item.due)}` : ""}
          </Text>
          <Text
            numberOfLines={1}
            style={[s.balance, remaining === 0 && s.completed]}
          >
            {remaining > 0 ? money(remaining) : "Pagado"}
          </Text>
        </View>
      </View>
      <Icon name="chevron-forward" size={16} color={C.muted} />
    </PressableScale>
  );
});

const s = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    ...cardElevation,
  },
  image: {
    width: 54,
    height: 62,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  info: { flex: 1, gap: 5, minWidth: 0 },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
  },
  product: { fontSize: 13, color: C.secondary },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
    marginTop: 2,
  },
  progressFill: { height: "100%", borderRadius: 999 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  caption: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  balance: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  completed: { color: C.green },
});
