import { memo } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { PressableScale, ProgressFill } from "../../components/ui";
import {
  balance,
  isOverdue,
  progress,
} from "../../domain/reservations";
import type { Product, Reservation } from "../../domain/types";
import { C, WALLET_COLORS } from "../../theme";
import { dateLabel } from "../../utils/dates";
import { money } from "../../utils/format";
import { stableIndex } from "../../utils/hash";

export const WALLET_CARD_HEIGHT = 220;
export const WALLET_CARD_PEEK = 66;

export const walletColor = (item: Reservation) =>
  item.delivered
    ? C.muted
    : WALLET_COLORS[stableIndex(item.id, WALLET_COLORS.length)];

export const WalletCard = memo(function WalletCard({
  item,
  product,
  today,
  stacked,
  onSelect,
}: {
  item: Reservation;
  product?: Product;
  today: string;
  stacked: boolean;
  onSelect: (id: string) => void;
}) {
  const remaining = balance(item);
  const overdue = isOverdue(item, today);
  const productName = product?.name || "Producto no disponible";
  const owedLabel = item.delivered
    ? "Entregado"
    : remaining === 0
      ? "Pagado"
      : money(remaining);
  const color = walletColor(item);
  const showPhoto = !stacked && !!product?.image;

  const body = (
    <>
      {showPhoto && <View style={s.shade} />}
      <View style={s.top}>
        <View style={s.titles}>
          <Text style={s.client} numberOfLines={1}>
            {item.client}
          </Text>
          <Text style={[s.product, overdue && s.overdue]} numberOfLines={1}>
            {overdue ? `${productName} · venció el ${dateLabel(item.due)}` : productName}
          </Text>
        </View>
        <Text style={s.owed}>{owedLabel}</Text>
      </View>
      <View style={s.bottom}>
        <Text style={s.label}>
          {remaining > 0 ? "Resta" : "Total pagado"}
        </Text>
        <View style={s.amountRow}>
          <Text style={s.amount} numberOfLines={1}>
            {money(remaining > 0 ? remaining : item.total)}
          </Text>
          <Text style={s.of}>
            {remaining > 0 ? `de ${money(item.total)}` : ""}
          </Text>
        </View>
        <View style={s.track}>
          <ProgressFill ratio={progress(item)} color="#fff" />
        </View>
        {!!item.due && !item.delivered && (
          <Text style={s.due}>Entrega {dateLabel(item.due)}</Text>
        )}
      </View>
    </>
  );

  return (
    <PressableScale
      accessibilityLabel={`${item.client}, ${productName}. ${owedLabel}${overdue ? ", vencido" : ""}`}
      onPress={() => onSelect(item.id)}
      scale={0.985}
      style={[
        s.card,
        { backgroundColor: color },
        stacked && s.stacked,
      ]}
    >
      {showPhoto ? (
        <ImageBackground
          source={{ uri: product.image }}
          style={s.fill}
          imageStyle={s.image}
        >
          {body}
        </ImageBackground>
      ) : (
        <View style={s.fill}>{body}</View>
      )}
    </PressableScale>
  );
});

const s = StyleSheet.create({
  card: {
    height: WALLET_CARD_HEIGHT,
    borderRadius: 20,
    overflow: "hidden",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.16)",
    boxShadow: "0 -2px 12px rgba(0, 0, 0, 0.16)",
  },
  stacked: { marginBottom: WALLET_CARD_PEEK - WALLET_CARD_HEIGHT },
  fill: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 15,
    justifyContent: "space-between",
  },
  image: { borderRadius: 20 },
  shade: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage:
      "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.85) 80%)",
  },
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  titles: { flex: 1, minWidth: 0, gap: 1 },
  client: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  product: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.75)" },
  overdue: { color: "#FFD9D4" },
  owed: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  bottom: { gap: 2 },
  label: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.7)" },
  amountRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  amount: {
    flexShrink: 1,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -1.2,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  of: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.7)",
    paddingBottom: 5,
  },
  track: {
    height: 5,
    borderRadius: 3,
    marginTop: 10,
    backgroundColor: "rgba(255,255,255,0.25)",
    overflow: "hidden",
  },
  due: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255,255,255,0.75)",
  },
});
