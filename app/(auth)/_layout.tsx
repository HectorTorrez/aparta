import { Stack } from "expo-router";
import { C } from "../../src/theme";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: C.bg },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen
        name="register"
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Atrás",
          headerTintColor: C.dark,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg },
        }}
      />
      <Stack.Screen
        name="forgot-password"
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Atrás",
          headerTintColor: C.dark,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg },
        }}
      />
    </Stack>
  );
}
