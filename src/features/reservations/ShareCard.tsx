import { Icon } from "@/components/ui";
import { Reservation } from "@/data";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

export function ShareCard({
  onPreview,
  openNew,
}: {
  onPreview: (item: Reservation) => void;
  openNew: () => void;
}) {
  const { store } = useStore();
  return (
    <View style={s.rightColumn}>
      <View style={s.shareCard}>
        <View style={s.shareTop}>
          <Icon name="link-outline" color={C.purple} size={19} />
          <Text style={s.shareEyebrow}>CUENTAS CLARAS</Text>
        </View>
        <Text style={s.shareTitle}>Un link.{"\n"}Cero «¿cuánto debo?»</Text>
        <Text style={s.shareBody}>
          Tu cliente ve su apartado y su saldo.{"\n"}Sin descargar nada, sin
          preguntar.
        </Text>
        <View style={s.phoneScene}>
          <View style={s.sceneCircle} />
          <View style={s.phone}>
            <View style={s.phoneNotch} />
            <View style={s.phoneBrand}>
              <View style={s.miniBrand}>
                <Icon name="layers-outline" size={11} color="#fff" />
              </View>
              <Text
                style={{
                  fontSize: 9,
                  color: "#686075",
                  fontWeight: "600",
                }}
              >
                Mi apartado
              </Text>
            </View>
            <View style={s.phoneProduct}>
              <Image
                source={{ uri: store.products[0]?.image }}
                style={{
                  width: 49,
                  height: 43,
                  borderRadius: 7,
                }}
              />
              <View style={{ gap: 5 }}>
                <View style={[s.skeleton, { width: 55 }]} />
                <View
                  style={[
                    s.skeleton,
                    { width: 36, backgroundColor: "#e8e4ef" },
                  ]}
                />
              </View>
            </View>
            <View style={s.phoneBalance}>
              <Text style={{ color: "#9a92a8", fontSize: 7 }}>
                Tu saldo pendiente
              </Text>
              <Text
                style={{
                  fontSize: 23,
                  fontWeight: "700",
                  color: "#6850b5",
                  marginTop: 5,
                }}
              >
                $60.00
              </Text>
              <View style={[s.miniProgress, { width: 100, marginTop: 10 }]}>
                <View style={[s.miniFill, { width: "50%" }]} />
              </View>
              <Text
                style={{
                  fontSize: 6,
                  color: "#a39bad",
                  marginTop: 6,
                }}
              >
                Ya abonaste $60.00 de $120.00
              </Text>
            </View>
            <View style={s.phonePayment}>
              <View style={s.phoneCheck}>
                <Icon name="checkmark" size={10} color="#67a98c" />
              </View>
              <View style={[s.skeleton, { width: 50 }]} />
              <Text style={{ fontSize: 7, color: "#77707d" }}>+$60.00</Text>
            </View>
          </View>
          <View style={s.floatingCheck}>
            <Icon name="checkmark" size={23} color="#fff" />
          </View>
          <View style={s.sceneStar}>
            <Icon name="sparkles" size={24} color="#c3afd9" />
          </View>
          <View style={s.sceneDot} />
        </View>
        <Pressable
          onPress={() => {
            if (store.reservations[0]) {
              const first = store.reservations[0];
              onPreview(first);
            } else openNew();
          }}
          style={s.shareLink}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: C.purple,
            }}
          >
            Así lo ve tu cliente
          </Text>
          <Icon name="arrow-forward" size={16} color={C.purple} />
        </Pressable>
      </View>
      <View style={s.smallNote}>
        <Icon name="shield-checkmark-outline" size={18} color="#a8a2b3" />
        <Text style={s.noteText}>
          Tu negocio es tuyo.{"\n"}Tus datos también.
        </Text>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  rightColumn: { width: 250 },
  shareCard: {
    backgroundColor: "#f1edf9",
    borderWidth: 1,
    borderColor: "#eae2f6",
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingTop: 22,
    overflow: "hidden",
    flex: 1,
  },
  shareTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  shareEyebrow: {
    fontSize: 7.5,
    color: "#a692c2",
    letterSpacing: 1.2,
    fontWeight: "600",
  },
  shareTitle: {
    color: "#6e578b",
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "600",
    letterSpacing: -0.5,
    marginTop: 17,
  },
  shareBody: { color: "#a293b3", fontSize: 9.2, lineHeight: 17, marginTop: 11 },
  phoneScene: {
    height: 227,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  sceneCircle: {
    width: 184,
    height: 184,
    backgroundColor: "#e7dff4",
    borderRadius: 92,
    position: "absolute",
    top: 29,
  },
  phone: {
    width: 143,
    height: 210,
    backgroundColor: "#fff",
    borderWidth: 4,
    borderColor: "#e9e1f3",
    borderRadius: 19,
    transform: [{ rotate: "-8deg" }],
    paddingHorizontal: 10,
    paddingTop: 18,
    boxShadow: "5px 8px 12px rgba(152,130,181,0.12)",
  },
  phoneNotch: {
    position: "absolute",
    width: 37,
    height: 5,
    backgroundColor: "#e6e0ec",
    borderRadius: 4,
    top: 5,
    left: 48,
  },
  phoneBrand: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: "#f5f2f8",
  },
  miniBrand: {
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: "#9a81cf",
    alignItems: "center",
    justifyContent: "center",
  },
  phoneProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 10,
  },
  skeleton: { height: 4, backgroundColor: "#bfb6cc", borderRadius: 2 },
  phoneBalance: {
    alignItems: "center",
    backgroundColor: "#f8f6fb",
    paddingVertical: 9,
    borderRadius: 7,
  },
  phonePayment: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 3,
    paddingTop: 13,
  },
  phoneCheck: {
    width: 17,
    height: 17,
    backgroundColor: "#edf7f0",
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingCheck: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#a0c3ad",
    position: "absolute",
    bottom: 17,
    right: 12,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "12deg" }],
    borderWidth: 3,
    borderColor: "#f1edf9",
  },
  sceneStar: {
    position: "absolute",
    top: 22,
    right: 6,
    transform: [{ rotate: "15deg" }],
  },
  sceneDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#cdbce3",
    position: "absolute",
    left: 8,
    bottom: 55,
  },
  shareLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#e2d8ef",
    paddingVertical: 19,
    marginTop: 5,
  },
  smallNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingTop: 16,
  },
  noteText: { fontSize: 9, color: "#b2aaba", lineHeight: 15 },
});
