import { paymentTimeline, type TimelineEvent } from "@/domain/reservations";
import type { Reservation } from "@/domain/types";
import { useThemedStyles } from "@/state/ThemeProvider";
import type { ThemeColors } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { money } from "@/utils/format";
import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

const eventDate = (date: string | undefined) =>
  date ? dateLabel(date) : "Sin fecha";

function eventTitle(event: TimelineEvent) {
  if (event.kind === "created") return "Apartado creado";
  if (event.kind === "delivered") return "Producto entregado";
  if (event.settled) return "Pago final";
  return event.first ? "Anticipo" : "Abono";
}

export const PaymentHistory = memo(function PaymentHistory({
  item,
}: {
  item: Reservation;
}) {
  const s = useThemedStyles(createStyles);
  const events = useMemo(() => paymentTimeline(item).reverse(), [item]);
  return (
    <View style={s.history}>
      <Text style={s.title} accessibilityRole="header">
        Historial
      </Text>
      {events.map((event, index) => (
        <View
          key={event.id}
          style={[s.row, index < events.length - 1 && s.rowDivider]}
        >
          <View style={s.text}>
            <Text style={s.event}>{eventTitle(event)}</Text>
            <Text style={s.date}>{eventDate(event.date)}</Text>
          </View>
          {event.kind === "payment" && (
            <Text style={s.amount}>{money(event.amount)}</Text>
          )}
        </View>
      ))}
    </View>
  );
});

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  history: { gap: 2 },
  title: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  text: { flex: 1, minWidth: 0 },
  event: { fontSize: 17, letterSpacing: -0.4, color: C.dark },
  date: { fontSize: 13, color: C.secondary },
  amount: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  });
