import { Stack } from "expo-router";
import { TabStack } from "../../../src/components/native/TabStack";
import { C } from "../../../src/theme";

export default function Layout() {
  return (
    <TabStack
      title="Clientes"
      createRoute="/cliente"
      createLabel="Nuevo cliente"
      createIcon="person-add-outline"
    >
      <Stack.Screen
        name="clienta"
        options={{
          title: "",
          headerBackButtonDisplayMode: "minimal",
          headerRight: undefined,
          headerStyle: { backgroundColor: C.bg },
          contentStyle: { backgroundColor: C.bg },
        }}
      />
    </TabStack>
  );
}
