import {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "../../components/BottomSheet";
import { ImageViewerModal } from "../../components/ImageViewerModal";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../../components/QueryState";
import { GroupedRow, GroupedSection } from "../../components/grouped";
import { Segmented } from "../../components/Segmented";
import {
  Btn,
  Icon,
  IconButton,
  PressableScale,
  ProductImage,
} from "../../components/ui";
import { STOCK_MAX } from "../../domain/limits";
import {
  AVAILABILITY_FILTERS,
  countByAvailability,
  filterByAvailability,
  filterProducts,
  productImages,
  stockLabel,
  type AvailabilityFilter,
} from "../../domain/products";
import type { Product } from "../../domain/types";
import {
  EMPTY_PRODUCTS,
  useDeleteProductMutation,
  useProductIndex,
  useProductsQuery,
  useUpdateProductStockMutation,
} from "../../queries/productQueries";
import { classifyQueryState } from "../../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../../queries/reservationQueries";
import { destructiveFeedback, selectionFeedback } from "../../services/feedback";
import { useFixture } from "../../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { useNotify } from "../../state/ToastProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../../theme";
import { count, money } from "../../utils/format";

const keyExtractor = (item: Product) => item.id;

const ProductTile = memo(function ProductTile({
  product,
  single,
  onPress,
}: {
  product: Product;
  single: boolean;
  onPress: (product: Product) => void;
}) {
  const s = useThemedStyles(createStyles);
  const soldOut = product.stock <= 0;
  return (
    <View style={single ? s.full : s.half}>
      <PressableScale
        accessibilityLabel={`${product.name}, ${money(product.price)}, ${stockLabel(product.stock)}`}
        onPress={() => onPress(product)}
        scale={0.975}
        style={s.tile}
      >
        <View style={s.photoWrap}>
          <ProductImage uri={product.image} style={s.photo} iconSize={28} />
          {soldOut && (
            <View style={s.badge}>
              <Text style={s.badgeText}>Agotado</Text>
            </View>
          )}
        </View>
        <Text style={s.name} numberOfLines={1}>
          {product.name}
        </Text>
        <View style={s.meta}>
          <Text style={s.price}>{money(product.price)}</Text>
          {!soldOut && (
            <Text style={s.stock} numberOfLines={1}>
              {product.stock === 1
                ? "Pieza única"
                : `${count(product.stock)} en stock`}
            </Text>
          )}
        </View>
      </PressableScale>
    </View>
  );
});

export function ProductCatalog({
  openNew,
  openProductForm,
}: {
  openNew: (id: string) => void;
  openProductForm: () => void;
}) {
  const fixture = useFixture();
  const productsQuery = useProductsQuery();
  const reservationsQuery = useReservationsQuery();
  const updateStockMutation = useUpdateProductStockMutation();
  const deleteProductMutation = useDeleteProductMutation();
  const products = productsQuery.data ?? EMPTY_PRODUCTS;
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const productIndex = useProductIndex();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const single = width < 340;
  const [query, setQuery] = useState("");
  const [availability, setAvailability] = useState<AvailabilityFilter>("Todos");
  const [refreshing, setRefreshing] = useState(false);
  const [managingId, setManagingId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const managing = managingId ? (productIndex.get(managingId) ?? null) : null;
  const managingImages = useMemo(
    () => (managing ? productImages(managing) : []),
    [managing],
  );
  const counts = useMemo(() => countByAvailability(products), [products]);
  const activeReservations = useMemo(
    () => reservations.filter((item) => !item.delivered).length,
    [reservations],
  );
  const filtered = useMemo(
    () =>
      filterByAvailability(filterProducts(products, deferredQuery), availability),
    [products, deferredQuery, availability],
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        productsQuery.refetch(),
        reservationsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [productsQuery, reservationsQuery]);

  const openManage = useCallback((product: Product) => {
    selectionFeedback();
    setManagingId(product.id);
    setSheetOpen(true);
  }, []);

  const closeManage = useCallback(() => setSheetOpen(false), []);

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => (
      <ProductTile product={item} single={single} onPress={openManage} />
    ),
    [single, openManage],
  );

  const changeStock = (delta: number) => {
    if (!managing) return;
    const next = Math.min(STOCK_MAX, Math.max(0, managing.stock + delta));
    if (next === managing.stock) return;
    selectionFeedback();
    updateStockMutation.mutate({ productId: managing.id, stock: next });
  };

  const confirmDelete = () => {
    if (!managing) return;
    const target = managing;
    const perform = () => {
      setSheetOpen(false);
      deleteProductMutation.mutate(target.id);
      destructiveFeedback();
      notify("Producto eliminado del catálogo.");
    };
    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        window.confirm(`¿Eliminar "${target.name}" del catálogo?`)
      ) {
        perform();
      }
      return;
    }
    Alert.alert(
      "¿Eliminar producto?",
      `"${target.name}" se quitará de tu catálogo. Los apartados ya creados se conservarán.`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: perform },
      ],
    );
  };

  const queryState = classifyQueryState(productsQuery, {
    hasData: productsQuery.data !== undefined,
    isEmpty: filtered.length === 0,
    fallbackError: "No pudimos cargar tu catálogo de productos.",
    ignoreStale: fixture !== "real",
  });

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando catálogo..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ??
          "No pudimos cargar tu catálogo de productos."
        }
        onRetry={() => void productsQuery.refetch()}
      />
    );
  }

  return (
    <>
      <FlatList
        key={single ? "single" : "grid"}
        data={filtered}
        numColumns={single ? 1 : 2}
        keyExtractor={keyExtractor}
        renderItem={renderProduct}
        style={s.screen}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={single ? undefined : s.rowWrap}
        contentContainerStyle={s.content}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={s.header}>
            <QuerySyncBanner
              banner={queryState.banner}
              onRefresh={() => void productsQuery.refetch()}
            />
            <Text style={s.summary}>
              {count(products.length)} producto{products.length !== 1 ? "s" : ""}
              {" · "}
              {count(activeReservations)} apartado
              {activeReservations !== 1 ? "s" : ""}
            </Text>
            {products.length > 0 && (
              <>
                <Segmented
                  options={AVAILABILITY_FILTERS}
                  value={availability}
                  onChange={setAvailability}
                  labels={{
                    Todos: "Todos",
                    Disponibles: `Disponibles ${count(counts.Disponibles)}`,
                    Agotados: `Agotados ${count(counts.Agotados)}`,
                  }}
                />
                <View style={s.search}>
                  <Icon name="search" size={17} color={colors.muted} />
                  <TextInput
                    accessibilityLabel="Buscar productos"
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Buscar producto o categoría"
                    placeholderTextColor={colors.muted}
                    style={s.input}
                    returnKeyType="search"
                  />
                  {query.length > 0 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Limpiar búsqueda"
                      hitSlop={12}
                      onPress={() => setQuery("")}
                    >
                      <Icon
                        name="close-circle"
                        size={17}
                        color={colors.muted}
                      />
                    </Pressable>
                  )}
                </View>
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Icon
                name="bag-handle-outline"
                size={28}
                color={colors.accent}
              />
            </View>
            <Text style={s.emptyTitle}>
              {products.length === 0
                ? "Tu catálogo está vacío"
                : "Sin productos que coincidan"}
            </Text>
            <Text style={s.emptyText}>
              {products.length === 0
                ? "Agrega tu primer producto con foto y precio para empezar a apartar."
                : "Prueba con otra búsqueda o cambia el filtro."}
            </Text>
            {products.length === 0 && (
              <View style={s.emptyButton}>
                <Btn label="Agregar producto" onPress={openProductForm} />
              </View>
            )}
          </View>
        }
      />

      <BottomSheet
        visible={sheetOpen && managing !== null}
        onClose={closeManage}
        closeLabel="Cerrar producto"
        style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
      >
        {managing && (
          <>
            <View style={s.sheetTop}>
              <View style={s.grabber} />
              <IconButton
                icon="close"
                label="Cerrar producto"
                onPress={closeManage}
                style={s.sheetClose}
              />
            </View>
            <View style={s.sheetHead}>
              <View style={s.sheetPhotos}>
                {managingImages.map((uri, index) => (
                  <Pressable
                    key={`${uri}-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver foto ${index + 1} de ${managing.name}`}
                    onPress={() => setViewerUri(uri)}
                    style={({ pressed }) => [pressed && s.pressed]}
                  >
                    <ProductImage
                      uri={uri}
                      style={
                        managingImages.length > 1
                          ? s.sheetPhotoSmall
                          : s.sheetPhoto
                      }
                      iconSize={32}
                    />
                  </Pressable>
                ))}
              </View>
              <Text style={s.sheetTitle} numberOfLines={2}>
                {managing.name}
              </Text>
              <Text style={s.sheetMeta}>
                {money(managing.price)} · {stockLabel(managing.stock)}
              </Text>
            </View>

            <GroupedSection
              header="Inventario"
              footer="Al apartarlo se descuenta una pieza. En 0 ya no aparece al crear apartados."
            >
              <GroupedRow
                label="Existencias"
                right={
                  <View style={s.stepper}>
                    <Text style={s.stepValue}>{count(managing.stock)}</Text>
                    <View style={s.stepButtons}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Restar una unidad"
                        accessibilityState={{ disabled: managing.stock <= 0 }}
                        disabled={managing.stock <= 0}
                        onPress={() => changeStock(-1)}
                        style={({ pressed }) => [
                          s.stepBtn,
                          pressed && s.pressed,
                          managing.stock <= 0 && s.disabled,
                        ]}
                      >
                        <Icon name="remove" size={18} color={colors.dark} />
                      </Pressable>
                      <View style={s.stepDivider} />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Sumar una unidad"
                        accessibilityState={{
                          disabled: managing.stock >= STOCK_MAX,
                        }}
                        disabled={managing.stock >= STOCK_MAX}
                        onPress={() => changeStock(1)}
                        style={({ pressed }) => [
                          s.stepBtn,
                          pressed && s.pressed,
                          managing.stock >= STOCK_MAX && s.disabled,
                        ]}
                      >
                        <Icon name="add" size={18} color={colors.dark} />
                      </Pressable>
                    </View>
                  </View>
                }
              />
            </GroupedSection>

            {managing.stock > 0 && (
              <Btn
                label="Apartar este producto"
                onPress={() => {
                  const id = managing.id;
                  setSheetOpen(false);
                  openNew(id);
                }}
              />
            )}
            <GroupedSection>
              <GroupedRow
                icon="trash-outline"
                iconColor={colors.danger}
                label="Eliminar producto"
                danger
                onPress={confirmDelete}
                chevron={false}
              />
            </GroupedSection>
          </>
        )}
      </BottomSheet>

      <ImageViewerModal uri={viewerUri} onClose={() => setViewerUri(null)} />
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  screen: { backgroundColor: C.surface },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: TAB_BAR_CLEARANCE,
    gap: 20,
  },
  header: { gap: 12 },
  summary: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
    color: C.secondary,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.fill,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 38,
  },
  input: {
    flex: 1,
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
    paddingVertical: 8,
    outlineWidth: 0,
  },
  rowWrap: { gap: 14 },
  full: { width: "100%" },
  half: { flex: 1, minWidth: 0 },
  tile: { gap: 8 },
  photoWrap: { borderRadius: 16, overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 0.82, backgroundColor: C.wash },
  badge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  badgeText: { fontSize: 12, fontWeight: "600", color: "#fff" },
  name: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
    color: C.dark,
  },
  meta: { gap: 1, marginTop: -4 },
  price: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  stock: { fontSize: 13, color: C.secondary, fontVariant: ["tabular-nums"] },
  empty: { alignItems: "center", gap: 10, paddingTop: 32 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  emptyText: {
    fontSize: 17,
    lineHeight: 23,
    color: C.secondary,
    textAlign: "center",
  },
  emptyButton: { alignSelf: "stretch", paddingTop: 12 },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 18,
  },
  sheetTop: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 28,
  },
  sheetClose: {
    position: "absolute",
    right: 0,
    top: -4,
  },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.handle,
  },
  sheetHead: { alignItems: "center", gap: 4 },
  sheetPhotos: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 8,
  },
  sheetPhoto: {
    width: 120,
    height: 120,
    borderRadius: 22,
    backgroundColor: C.wash,
  },
  sheetPhotoSmall: {
    width: 96,
    height: 96,
    borderRadius: 18,
    backgroundColor: C.wash,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    textAlign: "center",
  },
  sheetMeta: { fontSize: 15, color: C.secondary },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepValue: {
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  stepButtons: {
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    borderRadius: 8,
    backgroundColor: C.fill,
  },
  stepBtn: {
    width: 46,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDivider: { width: 1, height: 18, backgroundColor: C.tertiary },
  pressed: { opacity: 0.5 },
  disabled: { opacity: 0.35 },
  });
