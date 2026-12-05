import type { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { selectionFeedback } from "../services/feedback";
import { C } from "../theme";
import { Icon, type IconName } from "./ui";

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

export const TAB_ITEMS: Record<
  string,
  { label: string; icon: IconName; activeIcon: IconName }
> = {
  "(home)": { label: "Hoy", icon: "sunny-outline", activeIcon: "sunny" },
  apartados: { label: "Apartados", icon: "wallet-outline", activeIcon: "wallet" },
  productos: { label: "Catálogo", icon: "bag-outline", activeIcon: "bag" },
  clientes: { label: "Clientes", icon: "people-outline", activeIcon: "people" },
};

export function GlassTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[s.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <View style={[s.bar, glassBlur]} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const item = TAB_ITEMS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          const color = focused ? C.accent : "#3C3C43";
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.label}
              onPressIn={() => {
                if (!focused) selectionFeedback();
              }}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented)
                  navigateToTab(route.key);
              }}
              style={({ pressed }) => [
                s.item,
                focused && s.itemActive,
                pressed && s.pressed,
              ]}
            >
              <Icon
                name={focused ? item.activeIcon : item.icon}
                size={21}
                color={color}
              />
              <Text style={[s.label, { color }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const glassBlur = {
  backdropFilter: "blur(24px) saturate(180%)",
} as unknown as ViewStyle;

const s = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: 16,
  },
  bar: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 420,
    height: 62,
    padding: 4,
    borderRadius: 31,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.9)",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderRadius: 27,
  },
  itemActive: { backgroundColor: "rgba(0, 0, 0, 0.05)" },
  label: { fontSize: 10, fontWeight: "600", letterSpacing: 0.1 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
});
