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
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  FieldError,
  Icon,
  IconButton,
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
import { ChipList } from "../../components/ChipList";
import { selectionFeedback } from "../../services/feedback";
import { useProductIndex } from "../../queries/productQueries";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { count, money } from "../../utils/format";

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
  const s = useThemedStyles(createStyles);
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
          {[product.category.trim(), stockLabel(product.stock)]
            .filter(Boolean)
            .join(" · ")}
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

function SearchBox({
  query,
  onChange,
  label,
  clearLabel,
  autoFocus,
}: {
  query: string;
  onChange: (value: string) => void;
  label: string;
  clearLabel: string;
  autoFocus?: boolean;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.searchWrap}>
      <Icon name="search-outline" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={label}
        value={query}
        onChangeText={onChange}
        placeholder="Buscar producto o categoría…"
        placeholderTextColor={colors.muted}
        style={s.searchInput}
        returnKeyType="search"
        autoFocus={autoFocus}
      />
      {query ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={10}
          onPress={() => onChange("")}
        >
          <Icon name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function SelectedBanner({
  product,
  onExpand,
}: {
  product: Product;
  onExpand?: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.selectedBanner}>
      <ProductImage uri={product.image} style={s.selectedImage} />
      <View style={s.selectedInfo}>
        <Text style={s.selectedTag}>SELECCIONADO</Text>
        <Text style={s.selectedName} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={s.selectedMeta} numberOfLines={1}>
          {[product.category.trim(), money(product.price)]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>
      {onExpand ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ver catálogo completo"
          onPress={onExpand}
          style={({ pressed }) => [s.expandBtn, pressed && s.pressed]}
        >
          <Icon name="expand-outline" size={16} color={colors.dark} />
          <Text style={s.expandText}>Ver todo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function NoMatches({ onCreateProduct }: { onCreateProduct?: () => void }) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.empty}>
      <Icon name="search-outline" size={24} color={colors.muted} />
      <Text style={s.emptyTitle}>Sin coincidencias</Text>
      <Text style={s.emptySubtitle}>
        Prueba otro nombre o agrega un producto nuevo.
      </Text>
      {onCreateProduct ? (
        <Pressable
          accessibilityRole="button"
          onPress={onCreateProduct}
          style={s.newLink}
        >
          <Icon name="add-circle-outline" size={16} color={colors.accent} />
          <Text style={s.newLinkText}>Agregar producto</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const plural = (amount: number) => (amount === 1 ? "" : "s");

function InlineProducts({
  items,
  hiddenCount,
  value,
  tall,
  onSelect,
  onShowAll,
  onCreateProduct,
}: {
  items: Product[];
  hiddenCount: number;
  value: string;
  tall: boolean;
  onSelect: (id: string) => void;
  onShowAll: () => void;
  onCreateProduct?: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={[s.listContent, tall && s.listMinHeight]}>
      {items.length === 0 ? (
        <NoMatches onCreateProduct={onCreateProduct} />
      ) : (
        items.map((item) => (
          <ProductOptionRow
            key={item.id}
            product={item}
            selected={item.id === value}
            onSelect={onSelect}
          />
        ))
      )}
      {hiddenCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={onShowAll}
          style={({ pressed }) => [s.moreBtn, pressed && s.pressed]}
        >
          <Text style={s.moreBtnText}>
            Ver {count(hiddenCount)} producto{plural(hiddenCount)} más
          </Text>
          <Icon name="chevron-forward" size={15} color={colors.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

function PanelFooter({
  shown,
  total,
  onCreateProduct,
}: {
  shown: number;
  total: number;
  onCreateProduct?: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.panelFooter}>
      <Text style={s.countText}>
        {count(shown)} de {count(total)} producto{plural(total)}
      </Text>
      {onCreateProduct ? (
        <Pressable
          accessibilityRole="button"
          onPress={onCreateProduct}
          style={s.footerAction}
        >
          <Icon name="add" size={15} color={colors.accent} />
          <Text style={s.footerActionText}>Nuevo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CatalogModal({
  visible,
  query,
  onQueryChange,
  categoryOptions,
  category,
  onCategoryChange,
  products,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  categoryOptions: string[];
  category: string;
  onCategoryChange: (value: string) => void;
  products: Product[];
  value: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const renderOption = useCallback(
    ({ item }: { item: Product }) => (
      <ProductOptionRow
        product={item}
        selected={item.id === value}
        onSelect={onSelect}
      />
    ),
    [value, onSelect],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={s.modalRoot}>
        <View style={s.modalHeader}>
          <Text style={s.modalTitle}>Elige un producto</Text>
          <IconButton
            icon="close"
            label="Cerrar selector de productos"
            onPress={onClose}
          />
        </View>
        <View style={s.modalControls}>
          <SearchBox
            query={query}
            onChange={onQueryChange}
            label="Buscar producto"
            clearLabel="Limpiar búsqueda"
            autoFocus
          />
          {categoryOptions.length > 2 ? (
            <ChipList
              options={categoryOptions}
              selected={category}
              onSelect={onCategoryChange}
              contentContainerStyle={s.modalCategories}
            />
          ) : null}
        </View>
        <FlatList
          data={products}
          keyExtractor={keyExtractor}
          renderItem={renderOption}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.modalListContent}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          ListEmptyComponent={<NoMatches />}
        />
      </SafeAreaView>
    </Modal>
  );
}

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
  const s = useThemedStyles(createStyles);
  const productIndex = useProductIndex();
  const selected = productIndex.get(value);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [modalOpen, setModalOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const categoryOptions = useMemo(
    () => [ALL_CATEGORIES, ...productCategories(products)],
    [products],
  );
  const filtered = useMemo(
    () => filterProducts(products, deferredQuery, category),
    [products, deferredQuery, category],
  );
  const inlineProducts = useMemo(
    () => filtered.slice(0, INLINE_LIMIT),
    [filtered],
  );

  const choose = useCallback(
    (id: string) => {
      selectionFeedback();
      onChange(id);
      setModalOpen(false);
    },
    [onChange],
  );
  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);

  const showBanner = Boolean(selected) && products.length > 1;

  return (
    <View style={s.wrapper}>
      {selected && showBanner ? (
        <SelectedBanner
          product={selected}
          onExpand={products.length > 4 ? openModal : undefined}
        />
      ) : null}

      <View style={[s.panel, Boolean(error) && s.panelError]}>
        {products.length > 3 ? (
          <SearchBox
            query={query}
            onChange={setQuery}
            label="Buscar producto para apartar"
            clearLabel="Limpiar búsqueda de productos"
          />
        ) : null}

        {categoryOptions.length > 2 ? (
          <ChipList
            options={categoryOptions}
            selected={category}
            onSelect={setCategory}
            contentContainerStyle={s.categories}
          />
        ) : null}

        <InlineProducts
          items={inlineProducts}
          hiddenCount={filtered.length - inlineProducts.length}
          value={value}
          tall={products.length > 2}
          onSelect={choose}
          onShowAll={openModal}
          onCreateProduct={onCreateProduct}
        />

        <PanelFooter
          shown={filtered.length}
          total={products.length}
          onCreateProduct={onCreateProduct}
        />
      </View>

      <FieldError message={error} />

      <CatalogModal
        visible={modalOpen}
        query={query}
        onQueryChange={setQuery}
        categoryOptions={categoryOptions}
        category={category}
        onCategoryChange={setCategory}
        products={filtered}
        value={value}
        onSelect={choose}
        onClose={closeModal}
      />
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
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
  selectedInfo: { flex: 1, minWidth: 0, gap: 2 },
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
    flexShrink: 0,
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
    borderColor: C.accentSolid,
    backgroundColor: C.accentSolid,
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
