import {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Chip,
  FieldError,
  Icon,
  PressableScale,
  ProductImage,
} from "../../components/ui";
import {
  ALL_CATEGORIES,
  filterProducts,
  productCategories,
  stockLabel,
} from "../../domain/products";
import type { Product } from "../../domain/types";
import { selectionFeedback } from "../../services/feedback";
import { useProductIndex } from "../../state/StoreProvider";
import { C } from "../../theme";
import { money } from "../../utils/format";

const keyExtractor = (item: Product) => item.id;
const INLINE_LIMIT = 5;

const ProductOptionRow = memo(function ProductOptionRow({
  product,
  selected,
  onSelect,
}: {
  product: Product;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${product.name}, ${product.category}, ${money(product.price)}`}
      onPress={() => onSelect(product.id)}
      scale={0.985}
      style={[s.optionRow, selected && s.optionSelected]}
    >
      <ProductImage uri={product.image} style={s.optionImage} />
      <View style={s.optionInfo}>
        <Text style={s.optionCategory} numberOfLines={1}>
          {product.category} · {stockLabel(product.stock)}
        </Text>
        <Text style={s.optionName} numberOfLines={1}>
          {product.name}
        </Text>
      </View>
      <View style={s.optionRight}>
        <Text style={[s.optionPrice, selected && s.optionPriceSelected]}>
          {money(product.price)}
        </Text>
        <View style={[s.checkCircle, selected && s.checkCircleSelected]}>
          {selected && <Icon name="checkmark" size={14} color="#fff" />}
        </View>
      </View>
    </PressableScale>
  );
});

export function ProductPicker({
  products,
  value,
  onChange,
  error,
  onCreateProduct,
}: {
  products: Product[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
  onCreateProduct?: () => void;
}) {
  const productIndex = useProductIndex();
  const selected = productIndex.get(value);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [modalOpen, setModalOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const categories = useMemo(
    () => productCategories(products),
    [products],
  );
  const filtered = useMemo(
    () => filterProducts(products, deferredQuery, category),
    [products, deferredQuery, category],
  );

  const choose = useCallback(
    (id: string) => {
      selectionFeedback();
      onChange(id);
      setModalOpen(false);
    },
    [onChange],
  );

  const renderOption = useCallback(
    ({ item }: { item: Product }) => (
      <ProductOptionRow
        product={item}
        selected={item.id === value}
        onSelect={choose}
      />
    ),
    [value, choose],
  );

  const showSearch = products.length > 3;
  const showCategories = categories.length > 1;
  const inlineProducts = useMemo(
    () => filtered.slice(0, INLINE_LIMIT),
    [filtered],
  );
  const hiddenCount = filtered.length - inlineProducts.length;

  return (
    <View style={s.wrapper}>
      {selected && products.length > 1 && (
        <View style={s.selectedBanner}>
          <ProductImage uri={selected.image} style={s.selectedImage} />
          <View style={s.selectedInfo}>
            <Text style={s.selectedTag}>SELECCIONADO</Text>
            <Text style={s.selectedName} numberOfLines={1}>
              {selected.name}
            </Text>
            <Text style={s.selectedMeta}>
              {selected.category} · {money(selected.price)}
            </Text>
          </View>
          {products.length > 4 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver catálogo completo"
              onPress={() => setModalOpen(true)}
              style={({ pressed }) => [s.expandBtn, pressed && s.pressed]}
            >
              <Icon name="expand-outline" size={16} color={C.dark} />
              <Text style={s.expandText}>Ver todo</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={[s.panel, !!error && s.panelError]}>
        {showSearch && (
          <View style={s.searchWrap}>
            <Icon name="search-outline" size={18} color={C.muted} />
            <TextInput
              accessibilityLabel="Buscar producto para apartar"
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar producto o categoría…"
              placeholderTextColor={C.muted}
              style={s.searchInput}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda de productos"
                hitSlop={10}
                onPress={() => setQuery("")}
              >
                <Icon name="close-circle" size={18} color={C.muted} />
              </Pressable>
            )}
          </View>
        )}

        {showCategories && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.categories}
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

        <View style={[s.listContent, products.length > 2 && s.listMinHeight]}>
          {inlineProducts.length === 0 ? (
            <View style={s.empty}>
              <Icon name="search-outline" size={24} color={C.muted} />
              <Text style={s.emptyTitle}>Sin coincidencias</Text>
              <Text style={s.emptySubtitle}>
                Prueba otro nombre o agrega un producto nuevo.
              </Text>
              {onCreateProduct && (
                <Pressable
                  accessibilityRole="button"
                  onPress={onCreateProduct}
                  style={s.newLink}
                >
                  <Icon name="add-circle-outline" size={16} color={C.accent} />
                  <Text style={s.newLinkText}>Agregar producto</Text>
                </Pressable>
              )}
            </View>
          ) : (
            inlineProducts.map((item) => (
              <ProductOptionRow
                key={item.id}
                product={item}
                selected={item.id === value}
                onSelect={choose}
              />
            ))
          )}
          {hiddenCount > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setModalOpen(true)}
              style={({ pressed }) => [s.moreBtn, pressed && s.pressed]}
            >
              <Text style={s.moreBtnText}>
                Ver {hiddenCount} producto{hiddenCount !== 1 ? "s" : ""} más
              </Text>
              <Icon name="chevron-forward" size={15} color={C.accent} />
            </Pressable>
          )}
        </View>

        <View style={s.panelFooter}>
          <Text style={s.countText}>
            {filtered.length} de {products.length} producto
            {products.length !== 1 ? "s" : ""}
          </Text>
          {onCreateProduct && (
            <Pressable
              accessibilityRole="button"
              onPress={onCreateProduct}
              style={s.footerAction}
            >
              <Icon name="add" size={15} color={C.accent} />
              <Text style={s.footerActionText}>Nuevo</Text>
            </Pressable>
          )}
        </View>
      </View>

      <FieldError message={error} />

      <Modal
        visible={modalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalOpen(false)}
      >
        <SafeAreaView style={s.modalRoot}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Elige un producto</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar selector de productos"
              onPress={() => setModalOpen(false)}
              style={s.modalClose}
            >
              <Icon name="close-circle" size={28} color={C.muted} />
            </Pressable>
          </View>
          <View style={s.modalControls}>
            <View style={s.searchWrap}>
              <Icon name="search-outline" size={18} color={C.muted} />
              <TextInput
                accessibilityLabel="Buscar producto"
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar producto o categoría…"
                placeholderTextColor={C.muted}
                style={s.searchInput}
                autoFocus
              />
              {query.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                  hitSlop={10}
                  onPress={() => setQuery("")}
                >
                  <Icon name="close-circle" size={18} color={C.muted} />
                </Pressable>
              )}
            </View>
            {showCategories && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.modalCategories}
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
          </View>
          <FlatList
            data={filtered}
            keyExtractor={keyExtractor}
            renderItem={renderOption}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.modalListContent}
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={7}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { gap: 10 },
  selectedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: C.accentSoft,
    borderWidth: 1,
    borderColor: C.accentSoft,
  },
  selectedImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  selectedInfo: { flex: 1, gap: 2 },
  selectedTag: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: C.accent,
  },
  selectedName: { fontSize: 15, fontWeight: "600", color: C.dark },
  selectedMeta: {
    fontSize: 13,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  expandBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    minHeight: 36,
    borderRadius: 999,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  expandText: { fontSize: 12, fontWeight: "600", color: C.dark },
  panel: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    overflow: "hidden",
  },
  panelError: { borderColor: C.danger },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    backgroundColor: C.bg,
    borderBottomWidth: 1,
    borderColor: C.borderSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 10,
    outlineWidth: 0,
  },
  categories: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderColor: C.borderSubtle,
  },
  listContent: { padding: 8, gap: 6 },
  listMinHeight: { minHeight: 164 },
  moreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  moreBtnText: { fontSize: 13, fontWeight: "600", color: C.accent },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionSelected: {
    backgroundColor: C.accentSoft,
    borderColor: C.accent,
  },
  pressed: { opacity: 0.72 },
  optionImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  optionInfo: { flex: 1, gap: 2, minWidth: 0 },
  optionCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: C.secondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  optionName: { fontSize: 15, fontWeight: "600", color: C.dark },
  optionRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionPrice: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  optionPriceSelected: { color: C.accent },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surface,
  },
  checkCircleSelected: {
    borderColor: C.accent,
    backgroundColor: C.accent,
  },
  panelFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderColor: C.borderSubtle,
  },
  countText: { fontSize: 12, color: C.secondary, fontWeight: "500" },
  footerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footerActionText: { fontSize: 13, fontWeight: "600", color: C.accent },
  empty: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: "600", color: C.dark },
  emptySubtitle: { fontSize: 13, color: C.secondary, textAlign: "center" },
  newLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: C.accentSoft,
  },
  newLinkText: { fontSize: 13, fontWeight: "600", color: C.accent },
  modalRoot: { flex: 1, backgroundColor: C.bg },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: C.dark },
  modalClose: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  modalControls: {
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  modalCategories: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  modalListContent: { padding: 14, gap: 8, paddingBottom: 36 },
});
