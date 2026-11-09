import { Stack, router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { C } from "../../theme";
import { Icon } from "../ui";
export function TabStack({
  title,
  action,
}: {
  title: string;
  action: "profile" | "new" | "product";
}) {
  return (
    <Stack
      screenOptions={{
        title,
        headerShown: true,
        headerTitleStyle: { color: C.dark },
        headerLargeTitleEnabled: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.bg },
        headerLargeTitleStyle: {
          color: C.dark,
          fontSize: 34,
          fontWeight: "700",
        },
        headerTintColor: C.purple,
        contentStyle: { backgroundColor: C.bg },
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              action === "profile"
                ? "Mi cuenta"
                : action === "product"
                  ? "Agregar producto"
                  : "Nuevo apartado"
            }
            onPress={() => router.push(`/${action}`)}
            style={s.action}
          >
            <Icon
              name={
                action === "profile" ? "person-circle-outline" : "add-circle"
              }
              color={C.purple}
              size={28}
            />
          </Pressable>
        ),
      }}
    >
      <Stack.Screen name="index" options={{ title }} />
    </Stack>
  );
}
const s = StyleSheet.create({
  action: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
