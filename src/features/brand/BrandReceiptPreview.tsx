import { receiptColor, type StoreBrand } from "@/domain/brand";
import { FONTS } from "@/theme";
import { initials } from "@/utils/format";
import { thumbnailUrl } from "@/utils/images";
import { Image, StyleSheet, Text, View } from "react-native";

export function BrandReceiptPreview({
  storeName,
  brand,
}: {
  storeName: string;
  brand: StoreBrand;
}) {
  const backgroundColor = receiptColor(brand.color);
  const message = brand.message.trim();
  return (
    <View
      accessible
      accessibilityLabel="Ejemplo del enlace que recibe tu cliente"
      style={s.page}
    >
      <View style={s.store}>
        {brand.logoUrl ? (
          <Image
            source={{ uri: thumbnailUrl(brand.logoUrl, 160) }}
            style={s.logo}
            resizeMode="cover"
          />
        ) : (
          <View style={[s.logo, { backgroundColor }]}>
            <Text style={s.initials}>{initials(storeName)}</Text>
          </View>
        )}
        <View style={s.storeText}>
          <Text style={s.storeName} numberOfLines={1}>
            {storeName}
          </Text>
          <Text style={s.client}>Apartado de Lucía Pérez</Text>
        </View>
      </View>
      <View style={[s.card, { backgroundColor }]}>
        <Text style={s.product}>Bolso de cuero</Text>
        <Text style={s.balance}>$20.00</Text>
        <Text style={s.paid}>Pagado $45.00 de $65.00</Text>
        <View style={s.track}>
          <View style={s.fill} />
        </View>
      </View>
      {message ? <Text style={s.message}>{message}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#D5D5DB",
    backgroundColor: "#F5F5F7",
  },
  store: { flexDirection: "row", alignItems: "center", gap: 12 },
  storeText: { flex: 1, minWidth: 0 },
  storeName: { fontSize: 16, fontFamily: FONTS.bold, color: "#17171A" },
  client: { fontSize: 14, color: "#5B5B64" },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 16, fontFamily: FONTS.bold, color: "#fff" },
  card: { borderRadius: 16, padding: 18 },
  product: { fontSize: 15, fontFamily: FONTS.semibold, color: "#fff" },
  balance: {
    marginTop: 8,
    fontSize: 30,
    fontFamily: FONTS.bold,
    letterSpacing: -0.8,
    color: "#fff",
  },
  paid: { fontSize: 14, color: "rgba(255, 255, 255, 0.85)" },
  track: {
    height: 6,
    marginTop: 12,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  fill: { width: "69%", height: "100%", backgroundColor: "#fff" },
  message: {
    padding: 14,
    borderRadius: 16,
    overflow: "hidden",
    fontSize: 14,
    lineHeight: 20,
    color: "#17171A",
    backgroundColor: "#fff",
  },
});
