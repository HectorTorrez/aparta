import { paymentTimeline, type TimelineEvent } from "@/domain/reservations";
import type { Reservation } from "@/domain/types";
import { useThemedStyles } from "@/state/ThemeProvider";
import type { ThemeColors } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { money } from "@/utils/format";
import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

type TimelineRowView = {
  title: string;
  detail: string;
  amount?: string;
};

function describeEvent(event: TimelineEvent): TimelineRowView {
  switch (event.kind) {
    case "created":
      return {
        title: dateLabel(event.date),
        detail: `Apartado creado · total ${money(event.total)}`,
      };
    case "payment":
      return {
        title: dateLabel(event.date),
        detail: event.settled
          ? "Liquidado"
          : event.first
            ? `Anticipo · saldo ${money(event.balanceAfter)}`
            : `Abono · saldo ${money(event.balanceAfter)}`,
        amount: `+${money(event.amount)}`,
      };
    case "delivered":
      return {
        title: event.date ? dateLabel(event.date) : "Sin fecha",
        detail: "Producto entregado",
      };
  }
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
        Abonos
      </Text>
      {item.payments.length === 0 && (
        <Text style={s.empty}>Todavía no hay abonos registrados.</Text>
      )}
      {events.map((event, index) => {
        const row = describeEvent(event);
        return (
          <View
            key={event.id}
            style={[s.row, index < events.length - 1 && s.rowDivider]}
          >
            <View style={s.text}>
              <Text style={s.date}>{row.title}</Text>
              <Text style={s.detail}>{row.detail}</Text>
            </View>
            {row.amount ? <Text style={s.amount}>{row.amount}</Text> : null}
          </View>
        );
      })}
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
  empty: { fontSize: 15, color: C.secondary, paddingVertical: 8 },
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
  date: { fontSize: 17, letterSpacing: -0.4, color: C.dark },
  detail: { fontSize: 13, color: C.secondary },
  amount: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  });
