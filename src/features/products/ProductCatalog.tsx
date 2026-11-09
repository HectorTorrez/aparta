import { Icon } from "@/components/ui";
import { money } from "@/data";
import { Page } from "@/navigation";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
export function ProductCatalog({
  page,
  desktop,
  navigate,
  openNew,
}: {
  page: Page;
  desktop: boolean;
  navigate: (page: Page) => void;
  openNew: (id?: string) => void;
}) {
  const { store } = useStore();
  return (
    <View style={s.productsSection}>
      <View style={s.productsHeading}>
        <View style={s.row}>
          <Text style={s.sectionHeading}>
            {page === "Productos" ? "Tu catálogo" : "Lo que tus clientes aman"}
          </Text>
          {page !== "Productos" && (
            <Text style={s.productHeadingNote}>
              Listos para el próximo apartado
            </Text>
          )}
        </View>
        {page !== "Productos" && (
          <Pressable onPress={() => navigate("Productos")} style={s.row}>
            <Text style={s.seeAll}>Ver productos</Text>
            <Icon name="arrow-forward" size={15} color={C.purple} />
          </Pressable>
        )}
      </View>
      <View style={[s.productGrid, !desktop && { gap: 12 }]}>
        {store.products
          .slice(0, page === "Productos" ? undefined : 4)
          .map((product) => (
            <Pressable
              key={product.id}
              onPress={() => openNew(product.id)}
              style={[s.productCard, { width: desktop ? "23.7%" : "48%" }]}
            >
              <View style={s.productImageWrap}>
                <Image source={{ uri: product.image }} style={s.productImage} />
                <View style={s.categoryBadge}>
                  <Text
                    style={{
                      fontSize: 9,
                      color: "#716a79",
                      fontWeight: "500",
                    }}
                  >
                    {product.category}
                  </Text>
                </View>
                <View style={s.productAdd}>
                  <Icon name="add" size={16} color="#777080" />
                </View>
              </View>
              <View style={s.productInfo}>
                <Text style={s.itemTitle} numberOfLines={1}>
                  {product.name}
                </Text>
                <View style={[s.between, { marginTop: 8 }]}>
                  <Text style={s.productPrice}>{money(product.price)}</Text>
                  <Text style={s.smallLabel}>Crear apartado ↗</Text>
                </View>
              </View>
            </Pressable>
          ))}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  productsSection: { marginTop: 29 },
  productsHeading: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 17,
  },
  productHeadingNote: { color: "#aaa2b4", fontSize: 9, marginLeft: 5 },
  seeAll: { fontSize: 10, color: "#9983c2" },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
  },
  productCard: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 9,
    backgroundColor: "#fff",
    overflow: "hidden",
    marginBottom: 2,
  },
  productImageWrap: {
    height: 147,
    backgroundColor: "#f0eeed",
    margin: 7,
    borderRadius: 6,
    overflow: "hidden",
  },
  productImage: { height: "100%", width: "100%", resizeMode: "cover" },
  categoryBadge: {
    position: "absolute",
    left: 8,
    top: 8,
    backgroundColor: "#ffffffed",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },
  productAdd: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: 25,
    height: 25,
    backgroundColor: "#ffffffef",
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 14 },
  productPrice: { fontSize: 12, color: "#817094", fontWeight: "600" },
});
