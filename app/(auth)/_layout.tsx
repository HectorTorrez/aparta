import { Stack } from "expo-router";
import { C } from "../../src/theme";

const subScreenOptions = {
  headerShown: true,
  title: "",
  headerBackTitle: "Atrás",
  headerTintColor: C.accent,
  headerShadowVisible: false,
  headerStyle: { backgroundColor: C.bg },
} as const;

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: C.bg },
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" options={subScreenOptions} />
      <Stack.Screen name="register" options={subScreenOptions} />
      <Stack.Screen name="forgot-password" options={subScreenOptions} />
    </Stack>
  );
}
