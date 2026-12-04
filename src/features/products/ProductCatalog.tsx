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
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Chip, Icon, PressableScale } from "../../components/ui";
import {
  ALL_CATEGORIES,
  filterProducts,
  productCategories,
  stockLabel,
} from "../../domain/products";
import type { Product } from "../../domain/types";
import { selectionFeedback, successFeedback } from "../../services/feedback";
import { useStore, useStoreActions } from "../../state/StoreProvider";
import { useNotify } from "../../state/ToastProvider";
import { C, cardElevation } from "../../theme";
import { money } from "../../utils/format";

const keyExtractor = (item: Product) => item.id;

const ProductCard = memo(function ProductCard({
  product,
  single,
  onPress,
  onManage,
}: {
  product: Product;
  single: boolean;
  onPress: (id: string) => void;
  onManage: (product: Product) => void;
}) {
  const soldOut = product.stock <= 0;
  return (
    <View style={single ? s.full : s.half}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={
          soldOut
            ? `Gestionar ${product.name}, agotado`
            : `Apartar ${product.name}, ${money(product.price)}, ${stockLabel(product.stock)}`
        }
        onPress={() => (soldOut ? onManage(product) : onPress(product.id))}
        scale={0.975}
        style={[s.card, soldOut && s.cardSoldOut]}
      >
        <View style={s.imageWrap}>
          <Image source={{ uri: product.image }} style={s.image} />
          <View style={s.categoryBadge}>
            <Text style={s.categoryText} numberOfLines={1}>
              {product.category}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Administrar stock de ${product.name}`}
            hitSlop={10}
            onPress={() => {
              selectionFeedback();
              onManage(product);
            }}
            style={s.manageBtn}
          >
            <Icon name="ellipsis-horizontal" size={16} color={C.dark} />
          </Pressable>
          <View
            style={[
              s.stockBadge,
              soldOut && s.stockBadgeSoldOut,
              product.stock === 1 && s.stockBadgeUnique,
            ]}
          >
            <Text
              style={[
                s.stockText,
                soldOut && s.stockTextSoldOut,
                product.stock === 1 && s.stockTextUnique,
              ]}
              numberOfLines={1}
            >
              {stockLabel(product.stock)}
            </Text>
          </View>
        </View>
        <View style={s.info}>
          <Text style={s.name} numberOfLines={2}>
            {product.name}
          </Text>
          <View style={s.priceRow}>
            <Text
              style={s.price}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {money(product.price)}
            </Text>
            {soldOut ? (
              <View style={s.soldOutPill}>
                <Text style={s.soldOutLabel}>Reabastecer</Text>
              </View>
            ) : (
              <View style={s.add}>
                <Icon name="add" size={14} color={C.accent} />
                <Text style={s.actionLabel}>Apartar</Text>
              </View>
            )}
          </View>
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
  const { products } = useStore();
  const actions = useStoreActions();
  const notify = useNotify();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const single = width < 360;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [refreshing, setRefreshing] = useState(false);
  const [managingId, setManagingId] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const managing = useMemo(
    () => products.find((item) => item.id === managingId) ?? null,
    [products, managingId],
  );

  const categories = useMemo(() => productCategories(products), [products]);
  const filtered = useMemo(
    () => filterProducts(products, deferredQuery, category),
    [products, deferredQuery, category],
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await actions.refresh();
    } finally {
      setRefreshing(false);
    }
  }, [actions]);

  const openManage = useCallback((product: Product) => {
    setManagingId(product.id);
  }, []);

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => (
      <ProductCard
        product={item}
        single={single}
        onPress={openNew}
        onManage={openManage}
      />
    ),
    [single, openNew, openManage],
  );

  const changeStock = (delta: number) => {
    if (!managing) return;
    const next = Math.max(0, managing.stock + delta);
    selectionFeedback();
    actions.updateProductStock(managing.id, next);
  };

  const confirmDelete = () => {
    if (!managing) return;
    const target = managing;
    const perform = () => {
      setManagingId(null);
      actions.deleteProduct(target.id);
      successFeedback();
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

  return (
    <>
      <FlatList
        key={single ? "single" : "grid"}
        data={filtered}
        numColumns={single ? 1 : 2}
        keyExtractor={keyExtractor}
        renderItem={renderProduct}
        contentInsetAdjustmentBehavior="never"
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
            tintColor={C.accent}
          />
        }
        ListHeaderComponent={
          <View style={s.header}>
            <Btn
              label="Agregar producto"
              icon="add"
              tone="accent"
              onPress={openProductForm}
            />
            {products.length > 0 && (
              <>
                <View style={s.search}>
                  <Icon name="search-outline" size={18} color={C.muted} />
                  <TextInput
                    accessibilityLabel="Buscar productos"
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Buscar por nombre o categoría…"
                    placeholderTextColor="#96998D"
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
                      <Icon name="close-circle" size={18} color={C.muted} />
                    </Pressable>
                  )}
                </View>
                {categories.length > 1 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.filters}
                  >
                    <Chip
                      label={ALL_CATEGORIES}
                      selected={category === ALL_CATEGORIES}
                      onPress={() => {
                        selectionFeedback();
                        setCategory(ALL_CATEGORIES);
                      }}
                    />
                    {categories.map((cat) => (
                      <Chip
                        key={cat}
                        label={cat}
                        selected={category === cat}
                        onPress={() => {
                          selectionFeedback();
                          setCategory(cat);
                        }}
                      />
                    ))}
                  </ScrollView>
                )}
                <Text style={s.count}>
                  {filtered.length} producto{filtered.length !== 1 ? "s" : ""}
                </Text>
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <Icon name="pricetag-outline" size={26} color={C.accent} />
            </View>
            <Text style={s.emptyTitle}>
              {products.length === 0
                ? "Tu catálogo está vacío"
                : "Sin productos que coincidan"}
            </Text>
            <Text style={s.emptySubtitle}>
              {products.length === 0
                ? "Agrega tu primer producto con foto y precio para empezar a apartar."
                : "Prueba con otra búsqueda o cambia de categoría."}
            </Text>
          </View>
        }
      />

      <Modal
        visible={managing !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setManagingId(null)}
      >
        <View style={s.sheetBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar menú de producto"
            style={StyleSheet.absoluteFill}
            onPress={() => setManagingId(null)}
          />
          {managing && (
            <View
              style={[
                s.sheet,
                { paddingBottom: Math.max(insets.bottom, 16) + 8 },
              ]}
            >
              <View style={s.grabber} />
              <View style={s.sheetHead}>
                <Image
                  source={{ uri: managing.image }}
                  style={s.sheetThumb}
                />
                <View style={s.flex}>
                  <Text style={s.sheetTitle} numberOfLines={1}>
                    {managing.name}
                  </Text>
                  <Text style={s.sheetMeta}>
                    {money(managing.price)} · {stockLabel(managing.stock)}
                  </Text>
                </View>
              </View>

              <View style={s.stockControl}>
                <Text style={s.stockLabel}>Unidades disponibles</Text>
                <View style={s.stepper}>
                  <PressableScale
                    accessibilityLabel="Restar una unidad"
                    disabled={managing.stock <= 0}
                    onPress={() => changeStock(-1)}
                    scale={0.92}
                    style={s.stepBtn}
                  >
                    <Icon name="remove" size={20} color={C.dark} />
                  </PressableScale>
                  <Text style={s.stepValue}>{managing.stock}</Text>
                  <PressableScale
                    accessibilityLabel="Sumar una unidad"
                    onPress={() => changeStock(1)}
                    scale={0.92}
                    style={s.stepBtn}
                  >
                    <Icon name="add" size={20} color={C.dark} />
                  </PressableScale>
                </View>
                <View style={s.quickStockRow}>
                  <Chip label="+1" onPress={() => changeStock(1)} />
                  <Chip label="+5" onPress={() => changeStock(5)} />
                  <Chip label="+10" onPress={() => changeStock(10)} />
                </View>
              </View>

              {managing.stock > 0 && (
                <Btn
                  label="Crear apartado con este producto"
                  icon="add"
                  tone="accent"
                  onPress={() => {
                    const id = managing.id;
                    setManagingId(null);
                    openNew(id);
                  }}
                />
              )}
              <Btn
                label="Eliminar producto"
                icon="trash-outline"
                secondary
                onPress={confirmDelete}
              />
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 14 },
  header: { gap: 14, paddingBottom: 6 },
  flex: { flex: 1, minWidth: 0, gap: 3 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 10,
    outlineWidth: 0,
  },
  filters: { gap: 8 },
  count: { fontSize: 12, fontWeight: "600", color: C.secondary },
  rowWrap: { gap: 12 },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
    ...cardElevation,
  },
  full: { width: "100%" },
  half: { flex: 1 },
  imageWrap: { position: "relative" },
  image: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: C.wash,
  },
  categoryBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(41, 45, 37, 0.78)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: "70%",
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#fff",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  manageBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardSoldOut: { opacity: 0.78 },
  stockBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  stockBadgeUnique: { backgroundColor: C.accentSoft },
  stockBadgeSoldOut: { backgroundColor: C.dark },
  stockText: { fontSize: 10, fontWeight: "700", color: C.dark },
  stockTextUnique: { color: C.accent },
  stockTextSoldOut: { color: "#fff" },
  soldOutPill: {
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: C.wash,
    alignItems: "center",
    justifyContent: "center",
  },
  soldOutLabel: { fontSize: 12, fontWeight: "600", color: C.dark },
  info: { padding: 12, gap: 10 },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    lineHeight: 20,
    minHeight: 40,
  },
  priceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  actionLabel: { fontSize: 12, fontWeight: "700", color: C.accent },
  add: {
    flexDirection: "row",
    gap: 3,
    paddingHorizontal: 10,
    minHeight: 32,
    borderRadius: 999,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 10,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: C.dark },
  emptySubtitle: {
    fontSize: 14,
    color: C.secondary,
    textAlign: "center",
    lineHeight: 20,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(25, 28, 22, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingTop: 12,
    gap: 14,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 4,
  },
  sheetHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  sheetThumb: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: C.wash,
  },
  sheetTitle: { fontSize: 17, fontWeight: "700", color: C.dark },
  sheetMeta: { fontSize: 13, color: C.secondary },
  stockControl: {
    backgroundColor: C.bg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  stockLabel: { fontSize: 13, fontWeight: "600", color: C.secondary },
  stepper: { flexDirection: "row", alignItems: "center", gap: 24 },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepValue: {
    fontSize: 28,
    fontWeight: "700",
    color: C.dark,
    minWidth: 44,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  quickStockRow: { flexDirection: "row", gap: 8 },
});
