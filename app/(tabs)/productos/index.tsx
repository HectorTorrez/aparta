import { router } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { ProductCatalog } from "../../../src/features/products/ProductCatalog";
export default function Products() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <ProductCatalog
        openNew={(id) =>
          router.push({ pathname: "/new", params: { productId: id } })
        }
      />
    </ScrollView>
  );
}
const s = StyleSheet.create({ content: { padding: 20, paddingBottom: 32 } });
