import { EASE_OUT_CSS } from "@/components/motion";
import { MoneyAmount, ProductImage, ProgressFill } from "@/components/ui";
import { balance, paid, progress } from "@/domain/reservations";
import type { Payment, Product, Reservation } from "@/domain/types";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { cardElevation, type ThemeColors } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { fitFontSize, initials, money } from "@/utils/format";
import { StyleSheet, Text, View } from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";

const AnimatedReceipt = createCSSAnimatedComponent(View);

const RECEIPT_ENTER_KEYFRAMES = {
  "0%": {
    opacity: 0,
    transform: [{ translateY: 14 }, { scale: 0.96 }],
  },
  "100%": {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
  },
};

export function ReceiptCard({
  storeName,
  reservation,
  product,
  latestPayment,
}: {
  storeName: string;
  reservation: Reservation;
  product?: Product;
  latestPayment?: Payment;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const remaining = balance(reservation);
  const totalPaid = paid(reservation);
  const settled = remaining === 0;
  const ratio = progress(reservation);
  const displayAmount = latestPayment ? latestPayment.amount : totalPaid;
  const displayLabel = money(displayAmount);
  const business = storeName || "Mi negocio";

  return (
    <AnimatedReceipt
      style={[
        s.card,
        {
          animationName: reduced ? undefined : RECEIPT_ENTER_KEYFRAMES,
          animationDuration: "280ms",
          animationTimingFunction: EASE_OUT_CSS,
        },
      ]}
    >
      <View style={s.header}>
        <View style={s.brandRow}>
          <View style={s.logo}>
            <Text style={s.logoText}>{initials(business) || "A"}</Text>
          </View>
          <View style={s.brandText}>
            <Text style={s.storeName} numberOfLines={1}>
              {business}
            </Text>
            <Text style={s.receiptMeta}>Comprobante</Text>
          </View>
        </View>
      </View>

      <View style={s.amountHero}>
        <Text style={s.amountCaption}>
          {latestPayment
            ? settled
              ? "Pago final"
              : "Abono"
            : "Total abonado"}
        </Text>
        <MoneyAmount
          value={displayAmount}
          size={fitFontSize(displayLabel, 42, 10, 26)}
          color={colors.dark}
          fractionOpacity={0.55}
        />
        {latestPayment && (
          <Text style={s.dateLine}>{dateLabel(latestPayment.date)}</Text>
        )}
      </View>

      <View style={s.divider} />

      <View style={s.productRow}>
        <ProductImage uri={product?.image} style={s.photo} />
        <View style={s.productInfo}>
          <Text style={s.clientName} numberOfLines={1}>
            {reservation.client}
          </Text>
          <Text style={s.productName} numberOfLines={1}>
            {product?.name || "Producto"}
          </Text>
        </View>
        <Text style={s.productTotal}>{money(reservation.total)}</Text>
      </View>

      <View style={s.progressBox}>
        <Text style={s.progressBalance}>
          {settled ? "Pagado por completo" : `Resta ${money(remaining)}`}
        </Text>
        <View style={s.track}>
          <ProgressFill ratio={ratio} color={colors.green} />
        </View>
      </View>

      <Text style={s.folio}>Folio {reservation.id}</Text>
    </AnimatedReceipt>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: C.surface,
      borderRadius: 24,
      padding: 20,
      gap: 16,
      ...(isDark ? {} : cardElevation),
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    brandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flex: 1,
      minWidth: 0,
    },
    logo: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: C.accentSolid,
      alignItems: "center",
      justifyContent: "center",
    },
    logoText: {
      color: C.accentInk,
      fontSize: 14,
      fontWeight: "700",
    },
    brandText: { flex: 1, minWidth: 0 },
    storeName: {
      fontSize: 15,
      fontWeight: "700",
      letterSpacing: -0.3,
      color: C.dark,
    },
    receiptMeta: {
      fontSize: 12,
      color: C.secondary,
    },
    amountHero: {
      alignItems: "center",
      gap: 4,
      paddingVertical: 8,
    },
    amountCaption: {
      fontSize: 13,
      fontWeight: "500",
      color: C.secondary,
    },
    dateLine: {
      fontSize: 13,
      color: C.muted,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
    },
    productRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    photo: {
      width: 44,
      height: 44,
      borderRadius: 11,
      backgroundColor: C.wash,
    },
    productInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    clientName: {
      fontSize: 15,
      fontWeight: "600",
      letterSpacing: -0.2,
      color: C.dark,
    },
    productName: {
      fontSize: 13,
      color: C.secondary,
    },
    productTotal: {
      fontSize: 15,
      fontWeight: "600",
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    progressBox: {
      gap: 8,
    },
    progressBalance: {
      fontSize: 14,
      fontWeight: "600",
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    track: {
      height: 6,
      borderRadius: 999,
      backgroundColor: C.border,
      overflow: "hidden",
    },
    folio: {
      fontSize: 13,
      color: C.muted,
      fontVariant: ["tabular-nums"],
    },
  });
