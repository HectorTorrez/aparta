import { Tabs } from "expo-router";
import { Icon } from "../../src/components/ui";
import { C } from "../../src/theme";
export default function WebTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "none",
        tabBarActiveTintColor: C.purple,
        tabBarStyle: { height: 72, paddingBottom: 12, paddingTop: 8 },
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: "Resumen",
          tabBarIcon: ({ focused }) => (
            <Icon name="home-outline" color={focused ? C.purple : C.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="apartados"
        options={{
          title: "Apartados",
          tabBarIcon: ({ focused }) => (
            <Icon name="wallet-outline" color={focused ? C.purple : C.muted} />
          ),
        }}
      />
      <Tabs.Screen
        name="productos"
        options={{
          title: "Productos",
          tabBarIcon: ({ focused }) => (
            <Icon
              name="pricetag-outline"
              color={focused ? C.purple : C.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="clientes"
        options={{
          title: "Clientes",
          tabBarIcon: ({ focused }) => (
            <Icon name="people-outline" color={focused ? C.purple : C.muted} />
          ),
        }}
      />
    </Tabs>
  );
}
