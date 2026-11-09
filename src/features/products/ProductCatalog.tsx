import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Icon } from "../../components/ui";
import { money } from "../../data";
import { useStore } from "../../state/StoreProvider";
import { C } from "../../theme";
export function ProductCatalog({ openNew }: { openNew: (id: string) => void }) {
  const { store } = useStore();
  const { width } = useWindowDimensions();
  const single = width < 360;
  return (
    <View style={s.grid}>
      {store.products.map((product) => (
        <Pressable
          key={product.id}
          accessibilityRole="button"
          accessibilityLabel={`Apartar ${product.name}, ${money(product.price)}`}
          onPress={() => openNew(product.id)}
          style={({ pressed }) => [
            s.card,
            { width: single ? "100%" : "48%", opacity: pressed ? 0.65 : 1 },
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
                <Icon name="add" size={20} color={C.purple} />
              </View>
            </View>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
  },
  card: { backgroundColor: "#fff", borderRadius: 20, overflow: "hidden" },
  image: { width: "100%", aspectRatio: 1, backgroundColor: "#eeeaf4" },
  info: { padding: 14, gap: 8 },
  category: { fontSize: 12, color: "#8b8197" },
  name: { fontSize: 16, fontWeight: "600", color: C.dark, lineHeight: 22 },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  price: { fontSize: 17, fontWeight: "600", color: C.purple },
  add: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f0ebfb",
    alignItems: "center",
    justifyContent: "center",
  },
});
