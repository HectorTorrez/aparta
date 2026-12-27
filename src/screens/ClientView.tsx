import { useState } from "react";
import { ImageBackground, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { GroupedRow, GroupedSection } from "../components/grouped";
import { Btn, Icon, MoneyAmount, ProgressFill } from "../components/ui";
import type { Snapshot } from "../domain/clientSnapshot";
import { balance, isOverdue, paid, progress } from "../domain/reservations";
import { PaymentHistory } from "../features/reservations/PaymentSummary";
import { reservationColor } from "../features/reservations/walletCardLayout";
import { useIsDark, useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { PHOTO_SCRIM, type ThemeColors } from "../theme";
import { dateTimeLabel, longDateLabel, today } from "../utils/dates";
import { fitFontSize, initials, money } from "../utils/format";

export function ClientView({
  publicView,
  onBack,
}: {
  publicView: Snapshot;
  onBack?: () => void;
}) {
  const isDark = useIsDark();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const { reservation, product, store, generated } = publicView;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const showPhoto = Boolean(product.image) && failedImage !== product.image;
  const remaining = balance(reservation);
  const overdue = isOverdue(reservation, today());
  const ratio = progress(reservation);
  const amountValue = remaining > 0 ? remaining : reservation.total;
  const amountLabel = money(amountValue);
  const currentStep = reservation.delivered ? 2 : remaining === 0 ? 1 : 0;
  const cardBody = (
    <>
      {showPhoto && <View style={s.shade} />}
      <View style={s.cardTop}>
        <Text style={s.cardProduct} numberOfLines={1}>
          {product.name}
        </Text>
        {overdue && (
          <View style={s.badge}>
            <Text style={s.badgeText}>Vencido</Text>
          </View>
        )}
      </View>
      <View>
        <Text style={s.cardLabel}>
          {remaining > 0 ? "Te falta pagar" : "Pagaste en total"}
        </Text>
        <View style={s.amountRow}>
          <MoneyAmount
            value={amountValue}
            size={fitFontSize(amountLabel, 42, 10, 24)}
            style={s.amount}
          />
          {remaining > 0 && (
            <Text style={s.of}>de {money(reservation.total)}</Text>
          )}
        </View>
        <View style={s.track}>
          <ProgressFill ratio={ratio} color="#fff" />
        </View>
      </View>
    </>
  );
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.page}>
          <View style={s.storeRow}>
            <View style={s.logo}>
              <Text style={s.logoText}>{initials(store) || "A"}</Text>
            </View>
            <View style={s.storeText}>
              <Text style={s.storeName} numberOfLines={1}>
                {store}
              </Text>
              <Text style={s.storeMeta}>
                Apartado de {reservation.client}
              </Text>
            </View>
          </View>

          <View
            style={[
              s.card,
              {
                backgroundColor:
                  reservationColor(reservation.id),
              },
            ]}
          >
            {showPhoto ? (
              <ImageBackground
                source={{ uri: product.image }}
                style={s.cardFill}
                imageStyle={s.cardImage}
                onError={() => setFailedImage(product.image)}
              >
                {cardBody}
              </ImageBackground>
            ) : (
              <View style={s.cardFill}>{cardBody}</View>
            )}
          </View>

          <View style={s.tracker}>
            {["Apartado", "Pagado", "Entregado"].map((label, index) => {
              const reached = index <= currentStep;
              return (
                <View key={label} style={s.trackerItem}>
                  <View style={s.trackerLineRow}>
                    <View
                      style={[
                        s.trackerConnector,
                        index === 0 && s.trackerConnectorHidden,
                        reached && s.trackerConnectorActive,
                      ]}
                    />
                    <View
                      style={[
                        s.trackerDot,
                        reached && s.trackerDotActive,
                      ]}
                    >
                      {reached && (
                        <Icon name="checkmark" size={11} color={colors.accentInk} />
                      )}
                    </View>
                    <View
                      style={[
                        s.trackerConnector,
                        index === 2 && s.trackerConnectorHidden,
                        index < currentStep && s.trackerConnectorActive,
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      s.trackerLabel,
                      reached && s.trackerLabelActive,
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>

          <GroupedSection>
            <GroupedRow
              label="Se entrega"
              value={
                reservation.delivered
                  ? "Ya entregado"
                  : reservation.due
                    ? longDateLabel(reservation.due)
                    : "Por coordinar"
              }
            />
            {remaining > 0 && (
              <GroupedRow label="Has pagado" value={money(paid(reservation))} />
            )}
            <GroupedRow label="Folio" value={reservation.id} />
          </GroupedSection>

          <View style={s.history}>
            <PaymentHistory item={reservation} />
          </View>

          <Text style={s.disclaimer}>
            Saldo al {dateTimeLabel(generated)}. Si hiciste otro abono, pide a{" "}
            {store} un enlace actualizado.
          </Text>

          <Text style={s.poweredText}>Hecho con Aparta</Text>

          {onBack && (
            <Btn label="Volver a mi negocio" secondary onPress={onBack} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40, alignItems: "center" },
  page: { width: "100%", maxWidth: 480, gap: 18 },
  storeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 4,
    paddingTop: 8,
  },
    logo: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.accentSolid,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    logoText: { color: C.accentInk, fontSize: 15, fontWeight: "700" },
  storeText: { flex: 1, minWidth: 0 },
  storeName: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: C.dark,
    flexShrink: 1,
  },
  storeMeta: { fontSize: 13, color: C.secondary },
  card: {
    height: 300,
    borderRadius: 24,
    overflow: "hidden",
  },
  cardFill: { flex: 1, padding: 20, justifyContent: "space-between" },
  cardImage: { borderRadius: 24 },
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: PHOTO_SCRIM,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cardProduct: {
    flex: 1,
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#B3122B",
    flexShrink: 0,
  },
  badgeText: { fontSize: 12, fontWeight: "600", color: "#fff" },
  cardLabel: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.85)" },
  amountRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  amount: {
    flexShrink: 1,
  },
  of: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.85)",
    paddingBottom: 6,
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 5,
    borderRadius: 3,
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.24)",
    overflow: "hidden",
  },
  tracker: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  trackerItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  trackerLineRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  trackerConnector: {
    flex: 1,
    height: 2,
    backgroundColor: C.border,
  },
  trackerConnectorHidden: {
    opacity: 0,
  },
  trackerConnectorActive: {
    backgroundColor: C.accent,
  },
  trackerDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  trackerDotActive: { backgroundColor: C.accentSolid },
  trackerLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: C.muted,
  },
  trackerLabelActive: { color: C.dark },
  history: {
    backgroundColor: C.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  disclaimer: {
    fontSize: 13,
    lineHeight: 18,
    color: C.secondary,
    paddingHorizontal: 16,
    textAlign: "center",
  },
  poweredText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.secondary,
    textAlign: "center",
  },
  });
