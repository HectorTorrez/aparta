import { memo } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Icon } from "../../components/ui";
import type { Product } from "../../domain/types";
import { useStore } from "../../state/StoreProvider";
import { money } from "../../utils/format";
import { C } from "../../theme";
const ProductCard = memo(function ProductCard({
  product,
  single,
  onPress,
}: {
  product: Product;
  single: boolean;
  onPress: (id: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Apartar ${product.name}, ${money(product.price)}`}
      onPress={() => onPress(product.id)}
      style={({ pressed }) => [
        s.card,
        single ? s.full : s.half,
        pressed && s.pressed,
      ]}
    >
      <Image source={{ uri: product.image }} style={s.image} />
      <View style={s.info}>
        <Text style={s.category}>{product.category}</Text>
        <Text style={s.name} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={s.priceRow}>
          <Text style={s.price}>{money(product.price)}</Text>
          <View style={s.add}>
            <Icon name="add" size={16} color={C.accent} />
            <Text style={s.actionLabel}>Apartar</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

export function ProductCatalog({ openNew }: { openNew: (id: string) => void }) {
  const { products } = useStore();
  const { width } = useWindowDimensions();
  const single = width < 360;
  if (!products.length)
    return (
      <Text style={s.name}>
        Tu catálogo está vacío. Toca «Agregar producto» para empezar.
      </Text>
    );
  return (
    <View style={s.grid}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          single={single}
          onPress={openNew}
        />
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: 12,
    rowGap: 24,
  },
  card: { marginBottom: 10 },
  full: { width: "100%" },
  half: { width: "48%" },
  pressed: { opacity: 0.65 },
  image: {
    width: "100%",
    aspectRatio: 0.9,
    borderRadius: 4,
    backgroundColor: C.wash,
  },
  info: { paddingTop: 12, gap: 6 },
  category: {
    fontSize: 10,
    color: C.secondary,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  name: { fontSize: 15, fontWeight: "500", color: C.dark, lineHeight: 21 },
  priceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: "500",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  actionLabel: { fontSize: 13, fontWeight: "600", color: C.accent },
  add: {
    flexDirection: "row",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    minHeight: 44,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
