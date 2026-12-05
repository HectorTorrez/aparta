import { memo } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { PressableScale, ProgressFill } from "../../components/ui";
import { describeWalletCard } from "../../domain/walletCard";
import type { Product, Reservation } from "../../domain/types";
import { C } from "../../theme";
import {
  WALLET_CARD_HEIGHT,
  WALLET_CARD_PEEK,
  walletColor,
} from "./walletCardLayout";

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
  const view = describeWalletCard(item, product, today);
  const color = walletColor(item);
  const photo = stacked ? undefined : product?.image;

  const body = (
    <>
      {photo ? <View style={s.shade} /> : null}
      <View style={s.top}>
        <View style={s.titles}>
          <Text style={s.client} numberOfLines={1}>
            {item.client}
          </Text>
          <Text style={[s.product, view.overdue && s.overdue]} numberOfLines={1}>
            {view.productLine}
          </Text>
        </View>
        <Text style={s.owed}>{view.owedLabel}</Text>
      </View>
      <View style={s.bottom}>
        <Text style={s.label}>{view.amountCaption}</Text>
        <View style={s.amountRow}>
          <Text style={s.amount} numberOfLines={1}>
            {view.amountLabel}
          </Text>
          <Text style={s.of}>{view.totalLabel}</Text>
        </View>
        <View style={s.track}>
          <ProgressFill ratio={view.progress} color="#fff" />
        </View>
        {view.dueLabel ? <Text style={s.due}>{view.dueLabel}</Text> : null}
      </View>
    </>
  );

  return (
    <PressableScale
      accessibilityLabel={view.accessibilityLabel}
      onPress={() => onSelect(item.id)}
      scale={0.985}
      style={[
        s.card,
        { backgroundColor: color },
        stacked && s.stacked,
      ]}
    >
      {photo ? (
        <ImageBackground
          source={{ uri: photo }}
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
