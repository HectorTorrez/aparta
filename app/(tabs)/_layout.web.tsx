import { Tabs } from "expo-router";
import { GlassTabBar } from "../../src/components/GlassTabBar";
import { TAB_ITEMS } from "../../src/components/tabItems";

const renderTabBar = (props: Parameters<typeof GlassTabBar>[0]) => (
  <GlassTabBar {...props} />
);

export default function WebTabs() {
  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{ headerShown: false, animation: "none" }}
    >
      {Object.entries(TAB_ITEMS).map(([name, item]) => (
        <Tabs.Screen key={name} name={name} options={{ title: item.label }} />
      ))}
    </Tabs>
  );
}
