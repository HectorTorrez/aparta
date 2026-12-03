import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ProductCatalog } from "../../../src/features/products/ProductCatalog";
import { Btn } from "../../../src/components/ui";
import { commonStyles } from "../../../src/theme";
const openReservation = (productId: string) =>
  router.push({ pathname: "/new", params: { productId } });
const openProductForm = () => router.push("/product");

export default function Products() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <View style={s.intro}>
        <Text style={commonStyles.sectionHeading}>
          Tu catálogo de productos
        </Text>
        <Text style={commonStyles.body}>
          Agrega lo que vendes. Para reservar un producto a un cliente, toca
          «Apartar».
        </Text>
        <Btn label="Agregar producto" icon="add" onPress={openProductForm} />
      </View>
      <ProductCatalog openNew={openReservation} />
    </ScrollView>
  );
}
const s = StyleSheet.create({
  content: { padding: 20, paddingBottom: 32, gap: 24 },
  intro: { gap: 12 },
});
