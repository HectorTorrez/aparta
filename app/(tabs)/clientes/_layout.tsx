import { Stack } from "expo-router";
import { TabStack } from "../../../src/components/native/TabStack";
import { useThemeColors } from "../../../src/state/ThemeProvider";

export default function Layout() {
  const colors = useThemeColors();
  return (
    <TabStack
      title="Clientes"
      createRoute="/cliente"
      createLabel="Agregar cliente"
      createIcon="person-add-outline"
    >
      <Stack.Screen
        name="clienta"
        options={{
          title: "",
          headerBackButtonDisplayMode: "minimal",
          headerRight: undefined,
          headerStyle: { backgroundColor: colors.bg },
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
    </TabStack>
  );
}
