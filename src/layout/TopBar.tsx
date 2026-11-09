import { Icon } from "@/components/ui";
import { initials } from "@/data";
import { Page } from "@/navigation";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { Pressable, StyleSheet, Text, View } from "react-native";
export function TopBar({
  page,
  desktop,
  setModal,
}: {
  page: Page;
  desktop: boolean;
  setModal: (modal: "profile" | "help") => void;
}) {
  const { store } = useStore();
  return (
    <View style={[s.topbar, !desktop && { paddingHorizontal: 20 }]}>
      <View style={s.row}>
        <Text style={s.breadcrumb}>{desktop ? "Mi negocio" : "aparta."}</Text>
        <Icon name="chevron-forward" size={12} color="#c3c1cd" />
        <Text style={s.breadcrumbCurrent}>{page}</Text>
      </View>
      <View style={[s.row, { gap: 22 }]}>
        {desktop && (
          <Text style={s.dateText}>
            {new Date().toLocaleDateString("es", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </Text>
        )}
        <Pressable
          accessibilityLabel="Ayuda"
          onPress={() => setModal("help")}
          style={s.notification}
        >
          <Icon name="notifications-outline" size={20} color="#777384" />
          <View style={s.notificationDot} />
        </Pressable>
        <Pressable
          accessibilityLabel="Editar mi cuenta"
          onPress={() => setModal("profile")}
          style={s.topAvatar}
        >
          <Text
            style={{
              fontSize: 11,
              color: "#8c7263",
              fontWeight: "600",
            }}
          >
            {initials(store.owner)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  topbar: {
    height: 75,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breadcrumb: { color: "#a3a0ac", fontSize: 11 },
  breadcrumbCurrent: { color: "#6e687b", fontSize: 11, fontWeight: "500" },
  dateText: { fontSize: 10, color: "#9f9aa8", textTransform: "capitalize" },
  notification: { position: "relative", padding: 5 },
  notificationDot: {
    position: "absolute",
    right: 5,
    top: 5,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#b1a0d8",
    borderWidth: 1,
    borderColor: "#fff",
  },
  topAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#f1e5dc",
    alignItems: "center",
    justifyContent: "center",
  },
});
