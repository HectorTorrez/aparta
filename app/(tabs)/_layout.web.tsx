import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../src/components/ui";
import { C } from "../../src/theme";

export default function WebTabs() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "none",
        tabBarActiveTintColor: C.dark,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          height: 58 + bottom,
          paddingBottom: bottom,
          paddingTop: 8,
          backgroundColor: C.surface,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: C.border,
        },
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: "Resumen",
          tabBarIcon: ({ focused }) => (
            <Icon
              name={focused ? "home" : "home-outline"}
              size={22}
              color={focused ? C.dark : C.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="apartados"
        options={{
          title: "Apartados",
          tabBarIcon: ({ focused }) => (
            <Icon
              name={focused ? "wallet" : "wallet-outline"}
              size={22}
              color={focused ? C.dark : C.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="productos"
        options={{
          title: "Productos",
          tabBarIcon: ({ focused }) => (
            <Icon
              name={focused ? "pricetag" : "pricetag-outline"}
              size={22}
              color={focused ? C.dark : C.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="clientes"
        options={{
          title: "Clientes",
          tabBarIcon: ({ focused }) => (
            <Icon
              name={focused ? "people" : "people-outline"}
              size={22}
              color={focused ? C.dark : C.muted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
