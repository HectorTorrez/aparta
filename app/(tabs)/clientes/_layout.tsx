import { Stack } from "expo-router";
import { TabStack } from "../../../src/components/native/TabStack";
import { C } from "../../../src/theme";

export default function Layout() {
  return (
    <TabStack
      title="Clientes"
      createRoute="/new"
      createLabel="Nuevo apartado"
      createIcon="person-add-outline"
    >
      <Stack.Screen
        name="clienta"
        options={{
          title: "",
          headerLargeTitle: false,
          headerBackTitle: "Clientes",
          headerRight: undefined,
          headerStyle: { backgroundColor: C.bg },
          contentStyle: { backgroundColor: C.bg },
        }}
      />
    </TabStack>
  );
}
