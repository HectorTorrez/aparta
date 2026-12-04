import { Icon } from "@/components/ui";
import {
  balance,
  paid,
  paymentTimeline,
  type TimelineEvent,
} from "@/domain/reservations";
import type { Reservation } from "@/domain/types";
import { C, commonStyles } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { money } from "@/utils/format";
import { memo, useMemo, type ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";

export const PaymentSummary = memo(function PaymentSummary({
  item,
}: {
  item: Reservation;
}) {
  const paidTotal = paid(item);
  const remaining = balance(item);
  return (
    <View style={s.paymentSummary}>
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Total
        </Text>
        <Text
          style={s.summaryValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(item.total)}
        </Text>
      </View>
      <View style={s.divider} />
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Abonado
        </Text>
        <Text
          style={[s.summaryValue, { color: C.green }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(paidTotal)}
        </Text>
      </View>
      <View style={s.divider} />
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Por pagar
        </Text>
        <Text
          style={[
            s.summaryValue,
            { color: remaining > 0 ? C.accent : C.green },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(remaining)}
        </Text>
      </View>
    </View>
  );
});

type IconName = ComponentProps<typeof Icon>["name"];

type TimelineRowView = {
  icon: IconName;
  tone: "green" | "accent" | "neutral";
  title: string;
  detail: string;
  amount?: string;
};

function describeEvent(event: TimelineEvent): TimelineRowView {
  switch (event.kind) {
    case "created":
      return {
        icon: "bookmark-outline",
        tone: "neutral",
        title: "Apartado creado",
        detail: `${dateLabel(event.date)} · Total ${money(event.total)}`,
      };
    case "payment":
      return {
        icon: event.settled ? "checkmark-done" : "checkmark",
        tone: "green",
        title: event.settled
          ? "Pagado por completo"
          : event.first
            ? "Primer abono"
            : "Abono recibido",
        detail: event.settled
          ? `${dateLabel(event.date)} · Saldo liquidado`
          : `${dateLabel(event.date)} · Saldo ${money(event.balanceAfter)}`,
        amount: `+${money(event.amount)}`,
      };
    case "delivered":
      return {
        icon: "bag-check-outline",
        tone: "accent",
        title: "Producto entregado",
        detail: event.date ? dateLabel(event.date) : "Fecha no registrada",
      };
  }
}

export const PaymentHistory = memo(function PaymentHistory({
  item,
}: {
  item: Reservation;
}) {
  const events = useMemo(() => paymentTimeline(item).reverse(), [item]);
  const count = item.payments.length;
  return (
    <View style={s.history}>
      <View style={s.historyHead}>
        <Text style={s.sectionHeading}>Historial de pagos</Text>
        <Text style={s.smallLabel}>
          {count} abono{count !== 1 ? "s" : ""}
        </Text>
      </View>
      {count === 0 && (
        <View style={s.emptyHistory}>
          <Icon name="receipt-outline" size={20} color={C.muted} />
          <Text style={s.body}>Todavía no hay abonos registrados.</Text>
        </View>
      )}
      {events.map((event, index) => {
        const row = describeEvent(event);
        return (
          <View
            key={event.id}
            style={[
              s.historyRow,
              index === events.length - 1 && s.historyRowLast,
            ]}
          >
            <View style={[s.historyIcon, toneStyles[row.tone]]}>
              <Icon name={row.icon} size={14} color={toneColors[row.tone]} />
            </View>
            <View style={s.flex}>
              <Text style={s.itemTitle}>{row.title}</Text>
              <Text style={s.smallLabel}>{row.detail}</Text>
            </View>
            {row.amount && <Text style={s.amountText}>{row.amount}</Text>}
          </View>
        );
      })}
    </View>
  );
});

const toneColors = {
  green: C.green,
  accent: C.accent,
  neutral: C.secondary,
} as const;

const s = StyleSheet.create({
  ...commonStyles,
  history: { gap: 12 },
  historyHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  flex: { flex: 1 },
  paymentSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 14,
    backgroundColor: C.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 8,
  },
  metricCol: { flex: 1, gap: 4 },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: C.border,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  emptyHistory: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  historyRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  historyIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  amountText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.green,
    fontVariant: ["tabular-nums"],
  },
});

const toneStyles = StyleSheet.create({
  green: { backgroundColor: C.greenSoft },
  accent: { backgroundColor: C.accentSoft },
  neutral: { backgroundColor: C.bg },
});
