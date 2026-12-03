import {
  ActionSheetIOS,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Icon } from "../../components/ui";
import type { Product } from "../../domain/types";
import { selectionFeedback } from "../../services/feedback";
import { C } from "../../theme";
import { money } from "../../utils/format";
export function ProductPicker({
  products,
  value,
  onChange,
}: {
  products: Product[];
  value: string;
  onChange: (id: string) => void;
}) {
  const selected = products.find((product) => product.id === value);
  const choose = (id: string) => {
    selectionFeedback();
    onChange(id);
  };
  if (Platform.OS === "ios")
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Producto: ${selected?.name || "Elegir producto"}`}
        onPress={() =>
          ActionSheetIOS.showActionSheetWithOptions(
            {
              title: "Elige un producto",
              options: [
                ...products.map(
                  (product) => `${product.name} · ${money(product.price)}`,
                ),
                "Cancelar",
              ],
              cancelButtonIndex: products.length,
            },
            (index) => {
              if (index < products.length) choose(products[index].id);
            },
          )
        }
        style={({ pressed }) => [s.row, pressed && s.pressed]}
      >
        <Image source={{ uri: selected?.image }} style={s.image} />
        <View style={s.flex}>
          <Text style={s.name}>{selected?.name || "Elegir producto"}</Text>
          <Text style={s.price}>
            {selected ? money(selected.price) : "Selecciona del catálogo"}
          </Text>
        </View>
        <Icon name="chevron-expand" color={C.accent} />
      </Pressable>
    );
  return (
    <View style={s.options}>
      {products.map((product) => (
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: value === product.id }}
          key={product.id}
          onPress={() => choose(product.id)}
          style={[s.row, value === product.id && s.selected]}
        >
          <Image source={{ uri: product.image }} style={s.image} />
          <View style={s.flex}>
            <Text style={s.name}>{product.name}</Text>
            <Text style={s.price}>{money(product.price)}</Text>
          </View>
          <Icon
            name={value === product.id ? "radio-button-on" : "radio-button-off"}
            color={C.accent}
          />
        </Pressable>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    backgroundColor: "#fff",
    borderRadius: 8,
    minHeight: 76,
  },
  pressed: { opacity: 0.6 },
  image: {
    width: 44,
    height: 44,
    borderRadius: 4,
    backgroundColor: "#E8E9E1",
  },
  flex: { flex: 1, gap: 5 },
  name: { fontSize: 16, fontWeight: "500", color: C.dark },
  price: { fontSize: 14, color: "#74766C" },
  options: { gap: 8 },
  selected: { borderWidth: 1, borderColor: C.accent },
});
