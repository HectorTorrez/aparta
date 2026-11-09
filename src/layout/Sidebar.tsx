import { Icon } from "@/components/ui";
import { balance, initials } from "@/data";
import { navigationItems, Page } from "@/navigation";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { Pressable, StyleSheet, Text, View } from "react-native";
export function Sidebar({
  page,
  navigate,
  setModal,
}: {
  page: Page;
  navigate: (page: Page) => void;
  setModal: (modal: "profile" | "help") => void;
}) {
  const { store } = useStore();
  const active = store.reservations.filter((item) => balance(item) > 0);
  return (
    <View style={s.sidebar}>
      <View style={s.brand}>
        <View style={s.brandMark}>
          <Icon name="layers-outline" color="#fff" size={23} />
        </View>
        <Text style={s.logo}>aparta</Text>
        <View style={s.logoDot} />
      </View>
      <Text style={s.sidebarCaption}>UN POQUITO MÁS CERCA</Text>
      <View style={s.storeBox}>
        <View style={s.storeIcon}>
          <Icon name="storefront-outline" size={19} color={C.purple} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.itemTitle}>{store.name}</Text>
          <Text style={s.smallLabel}>Tu espacio de ventas</Text>
        </View>
        <Icon name="chevron-down" size={14} />
      </View>
      <Text style={s.navLabel}>MI NEGOCIO</Text>
      {navigationItems.map((nav) => (
        <Pressable
          key={nav.name}
          onPress={() => navigate(nav.name)}
          style={[s.navItem, page === nav.name && s.navActive]}
        >
          <Icon
            name={nav.icon}
            color={page === nav.name ? C.purple : "#8d8b9b"}
            size={20}
          />
          <Text
            style={[
              s.navText,
              page === nav.name && {
                color: C.purple,
                fontWeight: "600",
              },
            ]}
          >
            {nav.name}
          </Text>
          {nav.name === "Apartados" && (
            <View style={s.navCount}>
              <Text
                style={{
                  color: C.purple,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {active.length}
              </Text>
            </View>
          )}
        </Pressable>
      ))}
      <View style={{ flex: 1 }} />
      <View style={s.sidebarTip}>
        <View style={s.tipIcon}>
          <Icon name="sparkles-outline" size={20} color={C.purple} />
        </View>
        <Text style={s.tipTitle}>
          Pequeños abonos.{"\n"}Grandes posibilidades.
        </Text>
        <Text style={s.tipBody}>
          Tú pones el talento.{"\n"}Nosotros, el orden.
        </Text>
        <View style={s.tipDoodle}>
          <View style={s.doodleLine} />
          <Icon name="heart-outline" size={24} color="#b9a8e5" />
        </View>
      </View>
      <Pressable onPress={() => setModal("help")} style={s.help}>
        <Icon name="help-circle-outline" size={19} />
        <Text style={s.body}>¿Necesitas una mano?</Text>
        <Icon name="arrow-up-right-box-outline" size={15} />
      </Pressable>
      <Pressable onPress={() => setModal("profile")} style={s.profile}>
        <View style={s.profileAvatar}>
          <Text style={{ color: "#987a68", fontWeight: "600" }}>
            {initials(store.owner)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.itemTitle}>{store.owner}</Text>
          <Text style={s.smallLabel}>Mi cuenta</Text>
        </View>
        <Icon name="ellipsis-horizontal" size={19} />
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  sidebar: {
    width: 228,
    backgroundColor: "#fff",
    borderRightWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 21,
    paddingTop: 34,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.purple,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-5deg" }],
  },
  logoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#b5a0dd",
    marginLeft: -8,
    marginTop: 18,
  },
  sidebarCaption: {
    fontSize: 7.6,
    color: "#aaa3b6",
    letterSpacing: 2.1,
    marginTop: 13,
    marginLeft: 9,
  },
  storeBox: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    backgroundColor: "#faf9fc",
    borderWidth: 1,
    borderColor: "#eeebf2",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 12,
    marginTop: 35,
    marginBottom: 31,
  },
  storeIcon: {
    backgroundColor: "#eee9f8",
    width: 33,
    height: 33,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: {
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 1.5,
    color: "#b5afbf",
    paddingHorizontal: 13,
    marginBottom: 14,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 14,
    borderRadius: 7,
    gap: 13,
    marginBottom: 5,
  },
  navActive: { backgroundColor: "#f0ecfb" },
  navText: { color: "#8b8597", fontSize: 13, flex: 1 },
  navCount: {
    backgroundColor: "#e4dcf8",
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 5,
  },
  sidebarTip: {
    backgroundColor: "#fbf9fd",
    borderWidth: 1,
    borderColor: "#f0ebf6",
    borderRadius: 10,
    padding: 17,
    marginTop: 45,
  },
  tipIcon: { marginBottom: 13 },
  tipTitle: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 19,
    color: "#6a5f7d",
  },
  tipBody: { fontSize: 10, color: "#aaa1b5", lineHeight: 17, marginTop: 8 },
  tipDoodle: { alignItems: "flex-end", marginTop: -12 },
  doodleLine: {
    height: 19,
    width: 58,
    borderBottomWidth: 1,
    borderColor: "#d2c4e4",
    borderBottomRightRadius: 30,
    transform: [{ rotate: "-18deg" }],
    marginBottom: -8,
    marginRight: 14,
  },
  help: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 24,
    paddingVertical: 10,
    justifyContent: "center",
  },
  profile: {
    borderTopWidth: 1,
    borderColor: C.border,
    marginTop: 14,
    paddingVertical: 23,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  profileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f2e6db",
    alignItems: "center",
    justifyContent: "center",
  },
});
