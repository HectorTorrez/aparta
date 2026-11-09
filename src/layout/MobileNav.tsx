import { Icon } from "@/components/ui";
import { navigationItems, Page } from "@/navigation";
import { C, commonStyles } from "@/theme";
import { Pressable, StyleSheet, Text, View } from "react-native";
export function MobileNav({
  page,
  navigate,
}: {
  page: Page;
  navigate: (page: Page) => void;
}) {
  return (
    <View style={s.mobileNav}>
      {navigationItems.map((nav) => (
        <Pressable
          key={nav.name}
          style={s.mobileNavItem}
          onPress={() => navigate(nav.name)}
        >
          <Icon
            name={nav.icon}
            color={page === nav.name ? C.purple : C.muted}
          />
          <Text
            style={{
              fontSize: 10,
              color: page === nav.name ? C.purple : C.muted,
            }}
          >
            {nav.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  mobileNav: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: C.border,
  },
  mobileNavItem: { flex: 1, alignItems: "center", gap: 5 },
});
