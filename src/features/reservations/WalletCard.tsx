import { memo, useState } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { TiltCard3D } from "../../components/TiltCard3D";
import { ProgressFill } from "../../components/ui";
import { describeWalletCard } from "../../domain/walletCard";
import type { Product, Reservation } from "../../domain/types";
import { selectionFeedback } from "../../services/feedback";
import { useThemeColors } from "../../state/ThemeProvider";
import { FONTS, PHOTO_SCRIM } from "../../theme";
import { fitFontSize } from "../../utils/format";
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
  const colors = useThemeColors();
  const view = describeWalletCard(item, product, today);
  const color = walletColor(item, colors);
  const photo = stacked ? undefined : product?.image;
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const showPhoto = Boolean(photo) && failedPhoto !== photo;

  const handlePress = () => {
    selectionFeedback();
    onSelect(item.id);
  };

  const body = (
    <>
      {showPhoto && <View style={s.shade} />}
      <View style={s.top}>
        <View style={s.titles}>
          <Text style={s.client} numberOfLines={1}>
            {item.client}
          </Text>
          <Text style={[s.product, view.overdue && s.overdue]} numberOfLines={1}>
            {view.productLine}
          </Text>
        </View>
        {(stacked || !view.pending) && (
          <Text style={s.owed}>{view.owedLabel}</Text>
        )}
      </View>
      {!stacked && (
        <View style={s.bottom}>
          <Text style={s.label}>{view.amountCaption}</Text>
          <View style={s.amountRow}>
            <Text
              style={[
                s.amount,
                { fontSize: fitFontSize(view.amountLabel, 34, 9, 22) },
              ]}
            >
              {view.amountLabel}
            </Text>
            {view.totalLabel ? <Text style={s.of}>{view.totalLabel}</Text> : null}
          </View>
          <View style={s.track}>
            <ProgressFill ratio={view.progress} color="#fff" />
          </View>
          {view.dueLabel ? <Text style={s.due}>{view.dueLabel}</Text> : null}
        </View>
      )}
    </>
  );

  return (
    <TiltCard3D
      accessibilityLabel={view.accessibilityLabel}
      onPress={handlePress}
      maxTilt={10}
      liftY={stacked ? -10 : 0}
      interactiveDrag={!stacked}
      containerStyle={stacked ? s.stacked : undefined}
      style={[s.card, { backgroundColor: color }]}
    >
      {showPhoto && photo ? (
        <ImageBackground
          source={{ uri: photo }}
          style={s.fill}
          imageStyle={s.image}
          onError={() => setFailedPhoto(photo)}
        >
          {body}
        </ImageBackground>
      ) : (
        <View style={s.fill}>{body}</View>
      )}
    </TiltCard3D>
  );
});

const s = StyleSheet.create({
  card: {
    height: WALLET_CARD_HEIGHT,
    borderRadius: 20,
    overflow: "hidden",
    boxShadow: "0 -3px 16px rgba(15, 23, 42, 0.22)",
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
    backgroundColor: PHOTO_SCRIM,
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
    fontFamily: FONTS.semibold,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  product: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.85)" },
  overdue: { color: "#FFD9D4" },
  owed: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
    fontVariant: ["tabular-nums"],
    flexShrink: 0,
  },
  bottom: { gap: 2 },
  label: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.85)" },
  amountRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  amount: {
    flexShrink: 1,
    fontFamily: FONTS.bold,
    fontWeight: "700",
    letterSpacing: -1.2,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  of: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.85)",
    paddingBottom: 5,
    flexShrink: 0,
    fontVariant: ["tabular-nums"],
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
    color: "rgba(255,255,255,0.85)",
  },
});
