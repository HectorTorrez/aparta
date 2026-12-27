import {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Icon,
  PressableScale,
  ProductImage,
} from "../../components/ui";
import {
  ALL_CATEGORIES,
  filterProducts,
  productCategories,
} from "../../domain/products";
import type { Product } from "../../domain/types";
import { ChipList } from "../../components/ChipList";
import { selectionFeedback } from "../../services/feedback";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { money } from "../../utils/format";

const INITIAL_VISIBLE = 5;
const MORE_STEP = 20;

const ProductOptionRow = memo(function ProductOptionRow({
  product,
  selected,
  onSelect,
}: {
  product: Product;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const colors = useThemeColors();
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
        <Text style={s.optionName} numberOfLines={1}>
          {product.name}
        </Text>
        <Text style={s.optionCategory} numberOfLines={1}>
          {product.category}
        </Text>
      </View>
      <Text style={s.optionPrice}>{money(product.price)}</Text>
      <View style={s.checkSlot}>
        {selected && <Icon name="checkmark" size={20} color={colors.accent} />}
      </View>
    </PressableScale>
  );
});

function SearchBox({
  query,
  onChange,
}: {
  query: string;
  onChange: (value: string) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.searchWrap}>
      <Icon name="search-outline" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel="Buscar producto"
        value={query}
        onChangeText={onChange}
        placeholder="Buscar producto o categoría"
        placeholderTextColor={colors.muted}
        style={s.searchInput}
        returnKeyType="search"
      />
      {query ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Limpiar búsqueda"
          hitSlop={10}
          onPress={() => onChange("")}
        >
          <Icon name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function NoMatches() {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.empty}>
      <Text style={s.emptyTitle}>Sin resultados</Text>
      <Text style={s.emptyText}>Prueba otro nombre o categoría.</Text>
    </View>
  );
}

export function ProductPicker({
  products,
  value,
  onChange,
  onCreateProduct,
}: {
  products: Product[];
  value: string;
  onChange: (id: string) => void;
  onCreateProduct: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const deferredQuery = useDeferredValue(query);

  const categoryOptions = useMemo(
    () => [ALL_CATEGORIES, ...productCategories(products)],
    [products],
  );
  const filtered = useMemo(
    () => filterProducts(products, deferredQuery, category),
    [products, deferredQuery, category],
  );
  const visible = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );

  const choose = useCallback(
    (id: string) => {
      selectionFeedback();
      onChange(id);
    },
    [onChange],
  );
  const showMore = () => setVisibleCount((current) => current + MORE_STEP);

  return (
    <View style={s.panel}>
      {products.length > 3 && <SearchBox query={query} onChange={setQuery} />}
      {categoryOptions.length > 2 && (
        <ChipList
          options={categoryOptions}
          selected={category}
          onSelect={setCategory}
          contentContainerStyle={s.categories}
        />
      )}
      {visible.length === 0 ? (
        <NoMatches />
      ) : (
        visible.map((item) => (
          <ProductOptionRow
            key={item.id}
            product={item}
            selected={item.id === value}
            onSelect={choose}
          />
        ))
      )}
      <View style={s.links}>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={onCreateProduct}
          style={({ pressed }) => pressed && s.pressed}
        >
          <Text style={s.link}>Agregar producto</Text>
        </Pressable>
        {filtered.length > visible.length && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={showMore}
            style={({ pressed }) => pressed && s.pressed}
          >
            <Text style={s.link}>Ver más</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    panel: {
      backgroundColor: C.surface,
      borderRadius: 16,
      padding: 12,
      gap: 8,
    },
    searchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
      minHeight: 44,
      borderRadius: 12,
      backgroundColor: C.fill,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: C.dark,
      paddingVertical: 10,
      outlineWidth: 0,
    },
    categories: { gap: 8, paddingVertical: 2 },
    optionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 8,
      borderRadius: 12,
    },
    optionSelected: { backgroundColor: C.accentSoft },
    optionImage: {
      width: 48,
      height: 48,
      borderRadius: 10,
      backgroundColor: C.wash,
    },
    optionInfo: { flex: 1, gap: 2, minWidth: 0 },
    optionName: { fontSize: 15, fontWeight: "600", color: C.dark },
    optionCategory: { fontSize: 13, color: C.secondary },
    optionPrice: {
      fontSize: 15,
      fontWeight: "600",
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    checkSlot: { width: 20, alignItems: "center" },
    empty: { paddingVertical: 24, alignItems: "center", gap: 4 },
    emptyTitle: { fontSize: 15, fontWeight: "600", color: C.dark },
    emptyText: { fontSize: 14, color: C.secondary },
    links: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 16,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    link: { fontSize: 15, fontWeight: "600", color: C.accent },
    pressed: { opacity: 0.6 },
  });
