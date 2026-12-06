import { Stack } from "expo-router";
import type { ReactNode } from "react";
import { C } from "../../theme";
import type { IconName } from "../ui";
import { HeaderActions, type HeaderCreateRoute } from "./HeaderActions";

export function TabStack({
  title,
  createRoute,
  createLabel,
  createIcon,
  background = C.surface,
  children,
}: {
  title: string;
  createRoute: HeaderCreateRoute;
  createLabel: string;
  createIcon?: IconName;
  background?: string;
  children?: ReactNode;
}) {
  return (
    <Stack
      screenOptions={{
        title,
        headerShown: true,
        headerLargeTitle: false,
        headerShadowVisible: false,
        headerTitleStyle: { color: C.dark, fontSize: 17, fontWeight: "600" },
        headerStyle: { backgroundColor: background },
        headerTintColor: C.accent,
        contentStyle: { backgroundColor: background },
        headerRight: () => (
          <HeaderActions
            createRoute={createRoute}
            createLabel={createLabel}
            createIcon={createIcon}
          />
        ),
      }}
    >
      <Stack.Screen name="index" options={{ title }} />
      {children}
    </Stack>
  );
}
