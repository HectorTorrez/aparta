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
        headerTitleStyle: { color: C.dark, fontSize: 17, fontWeight: "700" },
        headerLargeTitleEnabled: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.dark,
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
            hitSlop={8}
            onPress={() => router.push(`/${action}`)}
            style={({ pressed }) => [s.action, pressed && s.pressed]}
          >
            <Icon
              name={action === "profile" ? "person-circle-outline" : "add"}
              color={C.dark}
              size={action === "profile" ? 26 : 24}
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
  pressed: { opacity: 0.55 },
});
