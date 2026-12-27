import { GroupedRow, GroupedSection } from "@/components/grouped";
import { ImageViewerModal } from "@/components/ImageViewerModal";
import {
  Btn,
  Icon,
  IconButton,
  PressableScale,
  ProductImage,
  ProgressFill,
} from "@/components/ui";
import { productImages } from "@/domain/products";
import {
  describeReservationDetail,
  type ReservationDetailView,
} from "@/domain/reservationDetail";
import type { Product, Reservation } from "@/domain/types";
import { PaymentHistory } from "@/features/reservations/PaymentSummary";
import {
  destructiveFeedback,
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { shareReservationSummary } from "@/services/reservationSummary";
import { apiCreatePublicLink } from "@/services/storeApi";
import { openWhatsAppReminder } from "@/services/whatsapp";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "@/components/QueryState";
import { useProductIndex } from "@/queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "@/queries/profileQueries";
import { classifyQueryState, extractErrorMessage } from "@/queries/queryState";
import {
  useCancelReservationMutation,
  useMarkDeliveredMutation,
  useReservationQuery,
} from "@/queries/reservationQueries";
import { useStoreScope } from "@/queries/useStoreScope";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { today } from "@/utils/dates";
import { fitFontSize } from "@/utils/format";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ReceiptCard } from "./ReceiptCard";
import { reservationColor } from "./walletCardLayout";

const HERO_HEIGHT = 380;
const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

const glassBlur = {
  backdropFilter: "blur(20px)",
} as unknown as ViewStyle;

function confirmDestructive(title: string, message: string, onConfirm: () => void) {
  Alert.alert(title, message, [
    { text: "Volver", style: "cancel" },
    { text: "Cancelar apartado", style: "destructive", onPress: onConfirm },
  ]);
}

function MissingReservation() {
  const insets = useSafeAreaInsets();
  const s = useThemedStyles(createStyles);
  return (
    <View style={[s.missing, { paddingTop: insets.top + 60 }]}>
      <Text style={s.missingText}>No encontramos este apartado.</Text>
      <Pressable accessibilityRole="button" onPress={goBack}>
        <Text style={s.link}>Volver</Text>
      </Pressable>
    </View>
  );
}

function DetailHero({
  color,
  images,
  onSelectImage,
}: {
  color: string;
  images: string[];
  onSelectImage: (uri: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== activeIndex) setActiveIndex(index);
  };

  return (
    <View style={[s.hero, { backgroundColor: color }]}>
      {images.length > 1 ? (
        <>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            onScrollEndDrag={handleScroll}
          >
            {images.map((uri, index) => (
              <Pressable
                key={`${uri}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`Ver foto ${index + 1} de ${images.length}`}
                onPress={() => onSelectImage(uri)}
                style={{ width, height: HERO_HEIGHT }}
              >
                <ProductImage uri={uri} style={s.heroImage} />
              </Pressable>
            ))}
          </ScrollView>
          <View style={s.heroDots} pointerEvents="none">
            {images.map((uri, index) => (
              <View
                key={`dot-${uri}-${index}`}
                style={[s.heroDot, index === activeIndex && s.heroDotActive]}
              />
            ))}
          </View>
        </>
      ) : images.length === 1 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver foto del producto"
          onPress={() => onSelectImage(images[0])}
          style={s.heroImage}
        >
          <ProductImage uri={images[0]} style={s.heroImage} />
        </Pressable>
      ) : (
        <View style={s.heroFallback}>
          <Icon name="bag-handle-outline" size={64} color="rgba(255,255,255,0.6)" />
        </View>
      )}
    </View>
  );
}

function DetailTitle({
  client,
  view,
}: {
  client: string;
  view: ReservationDetailView;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.titleBlock}>
      <View style={s.titleRow}>
        <Text style={s.client}>{client}</Text>
        {view.overdue && (
          <View style={s.overduePill}>
            <Text style={s.overdueText}>{view.statusLabel}</Text>
          </View>
        )}
      </View>
      <Text style={s.product}>{view.productName}</Text>
    </View>
  );
}

function BalanceSummary({ view }: { view: ReservationDetailView }) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.balance}>
      <View style={s.balanceRow}>
        <View style={s.balanceMain}>
          <Text style={s.balanceLabel}>{view.amountCaption}</Text>
          <Text
            style={[
              s.balanceValue,
              { fontSize: fitFontSize(view.amountLabel, 40, 10, 24) },
            ]}
          >
            {view.amountLabel}
          </Text>
        </View>
        {view.paidLine ? <Text style={s.balanceOf}>{view.paidLine}</Text> : null}
      </View>
      <View style={s.track}>
        <ProgressFill ratio={view.progress} color={colors.accent} />
      </View>
    </View>
  );
}

function DetailActions({
  view,
  onPay,
  onDeliver,
  onMessage,
}: {
  view: ReservationDetailView;
  onPay: () => void;
  onDeliver: () => void;
  onMessage: () => void;
}) {
  const s = useThemedStyles(createStyles);
  if (view.primaryAction === "none") return null;
  const primaryLabel =
    view.primaryAction === "pay" ? "Registrar abono" : "Marcar como entregado";
  return (
    <View style={s.actions}>
      <PressableScale
        accessibilityLabel={primaryLabel}
        onPress={view.primaryAction === "pay" ? onPay : onDeliver}
        containerStyle={s.primaryWrap}
        style={s.primary}
      >
        <Text style={s.primaryText} numberOfLines={1}>
          {primaryLabel}
        </Text>
      </PressableScale>
      {view.canMessage ? (
        <IconButton
          icon="logo-whatsapp"
          label="Enviar por WhatsApp"
          tone="accentSoft"
          size={50}
          iconSize={22}
          onPress={onMessage}
        />
      ) : null}
    </View>
  );
}

function useReservationHandlers(
  item: Reservation,
  product: Product | undefined,
) {
  const { data: profile } = useProfileQuery();
  const { withFreshToken } = useStoreScope();
  const markDeliveredMutation = useMarkDeliveredMutation();
  const cancelReservationMutation = useCancelReservationMutation();
  const notify = useNotify();
  const storeName = (profile ?? EMPTY_PROFILE).name || "Mi negocio";

  const openPayment = () =>
    router.push({ pathname: "/pay", params: { id: item.id } });

  const deliver = () => {
    markDeliveredMutation.mutate({ reservationId: item.id });
    successFeedback();
    notify("Entrega registrada.");
  };

  const sendWhatsApp = async () => {
    selectionFeedback();
    try {
      const opened = await openWhatsAppReminder(storeName, item, product);
      if (!opened) notify("Este apartado no tiene WhatsApp registrado.", "error");
    } catch {
      errorFeedback();
      notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
    }
  };

  const share = () =>
    void shareReservationSummary(
      storeName,
      item,
      product,
      notify,
      async () => {
        const link = await withFreshToken((token) =>
          apiCreatePublicLink(token, item.id),
        );
        return link.url;
      },
    );

  const confirmCancel = () => {
    const message = item.delivered
      ? "Este apartado se eliminará del historial."
      : "Se eliminará este apartado y el producto volverá a estar disponible.";
    confirmDestructive("¿Cancelar apartado?", message, () => {
      cancelReservationMutation.mutate(item.id);
      destructiveFeedback();
      goBack();
      notify("Apartado cancelado.");
    });
  };

  return {
    storeName,
    openPayment,
    deliver,
    sendWhatsApp: () => void sendWhatsApp(),
    share,
    confirmCancel,
  };
}

function ReservationDetailContent({
  item,
  product,
  syncBanner,
  onRefresh,
}: {
  item: Reservation;
  product: Product | undefined;
  syncBanner: ReturnType<typeof classifyQueryState>["banner"];
  onRefresh: () => void;
}) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const view = describeReservationDetail(item, product, today());
  const handlers = useReservationHandlers(item, product);
  const images = productImages(product);

  return (
    <View style={s.root}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={s.scrollContent}
        style={s.root}
      >
        <DetailHero
          color={reservationColor(item.id)}
          images={images}
          onSelectImage={setViewerUri}
        />

        <View style={s.body}>
          <QuerySyncBanner banner={syncBanner} onRefresh={onRefresh} />
          <DetailTitle client={item.client} view={view} />
          <BalanceSummary view={view} />
          <DetailActions
            view={view}
            onPay={handlers.openPayment}
            onDeliver={handlers.deliver}
            onMessage={handlers.sendWhatsApp}
          />

          <GroupedSection background={colors.wash}>
            <GroupedRow label="Entrega" value={view.deliveryLabel} />
            <GroupedRow label="WhatsApp" value={view.phoneLabel} />
            <GroupedRow label="Folio" value={item.id} />
          </GroupedSection>

          <PaymentHistory item={item} />

          <GroupedSection background={colors.wash}>
            <GroupedRow
              label="Ver comprobante"
              onPress={() => {
                selectionFeedback();
                setReceiptOpen(true);
              }}
            />
            <GroupedRow
              label="Cancelar apartado"
              danger
              onPress={handlers.confirmCancel}
              chevron={false}
            />
          </GroupedSection>
        </View>
        <View style={{ height: insets.bottom + 32 }} />
      </ScrollView>

      <View style={[s.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <GlassButton icon="chevron-back" label="Atrás" onPress={goBack} />
        <GlassButton icon="share-outline" label="Compartir resumen" onPress={handlers.share} />
      </View>

      <ImageViewerModal uri={viewerUri} onClose={() => setViewerUri(null)} />

      <Modal
        visible={receiptOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReceiptOpen(false)}
      >
        <View style={s.receiptBackdrop}>
          <Pressable
            accessibilityLabel="Cerrar comprobante"
            style={StyleSheet.absoluteFill}
            onPress={() => setReceiptOpen(false)}
          />
          <View style={s.receiptSheet}>
            <ReceiptCard
              storeName={handlers.storeName}
              reservation={item}
              product={product}
              latestPayment={item.payments[item.payments.length - 1]}
            />
            <View style={s.receiptActions}>
              {view.canMessage ? (
                <Btn
                  label="Enviar por WhatsApp"
                  icon="logo-whatsapp"
                  onPress={() => {
                    setReceiptOpen(false);
                    handlers.sendWhatsApp();
                  }}
                />
              ) : (
                <Btn
                  label="Compartir resumen"
                  icon="share-outline"
                  onPress={() => {
                    setReceiptOpen(false);
                    handlers.share();
                  }}
                />
              )}
              <Btn
                label="Cerrar"
                secondary
                onPress={() => setReceiptOpen(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const reservationQuery = useReservationQuery(reservationId);
  const products = useProductIndex();
  const item = reservationQuery.data;
  const state = classifyQueryState(reservationQuery, {
    hasData: item !== undefined,
    isEmpty: item === undefined,
    fallbackError: "No pudimos cargar este apartado.",
  });

  if (state.view === "loading") {
    return <QueryLoadingState label="Cargando apartado..." />;
  }
  if (state.view === "error") {
    return (
      <QueryErrorState
        message={extractErrorMessage(
          reservationQuery.error,
          "No pudimos cargar este apartado.",
        )}
        onRetry={() => void reservationQuery.refetch()}
      />
    );
  }
  if (!item) return <MissingReservation />;
  return (
    <ReservationDetailContent
      item={item}
      product={products.get(item.productId)}
      syncBanner={state.banner}
      onRefresh={() => void reservationQuery.refetch()}
    />
  );
}

function GlassButton({
  icon,
  label,
  onPress,
}: {
  icon: "chevron-back" | "share-outline";
  label: string;
  onPress: () => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [s.glass, glassBlur, pressed && s.glassPressed]}
    >
      <Icon name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: C.surface },
  scrollContent: { flexGrow: 1 },
  missing: { flex: 1, alignItems: "center", gap: 12, backgroundColor: C.surface },
  missingText: { fontSize: 17, color: C.secondary },
  link: { fontSize: 17, color: C.accent, fontWeight: "600" },
  hero: { height: HERO_HEIGHT, overflow: "hidden" },
  heroImage: { width: "100%", height: "100%" },
  heroFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroDots: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 52,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  heroDotActive: {
    width: 18,
    backgroundColor: "#fff",
  },
  body: {
    marginTop: -40,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: C.surface,
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 22,
  },
  titleBlock: { gap: 4 },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  client: {
    flex: 1,
    minWidth: 0,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: C.dark,
  },
  overduePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.dangerSoft,
    flexShrink: 0,
    marginTop: 4,
  },
  overdueText: { fontSize: 13, fontWeight: "600", color: C.danger },
  product: { fontSize: 15, lineHeight: 20, color: C.secondary },
  balance: { gap: 10 },
  balanceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  balanceMain: { flexShrink: 1 },
  balanceLabel: { fontSize: 13, fontWeight: "500", color: C.secondary },
  balanceValue: {
    fontWeight: "700",
    letterSpacing: -1.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  balanceOf: {
    fontSize: 15,
    fontWeight: "500",
    color: C.secondary,
    paddingBottom: 6,
    textAlign: "right",
    flexShrink: 1,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: C.border,
    overflow: "hidden",
  },
  actions: { flexDirection: "row", gap: 10 },
  primaryWrap: { flex: 1, minWidth: 0 },
  primary: {
    width: "100%",
    height: 50,
    borderRadius: 25,
    paddingHorizontal: 20,
    backgroundColor: C.accentSolid,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: C.accentInk,
  },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  glass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  glassPressed: { opacity: 0.7, transform: [{ scale: 0.95 }] },
  receiptBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.58)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  receiptSheet: {
    width: "100%",
    maxWidth: 420,
    gap: 14,
  },
  receiptActions: {
    gap: 10,
  },
  });
