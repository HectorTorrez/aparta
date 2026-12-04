import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { C } from "../../theme";

export function AuthShell({
  title,
  subtitle,
  showBrand = true,
  children,
}: {
  title: string;
  subtitle: string;
  showBrand?: boolean;
  children: ReactNode;
}) {
  return (
    <SafeAreaView
      edges={showBrand ? ["top", "bottom"] : ["bottom"]}
      style={s.root}
    >
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          contentContainerStyle={[
            s.scroll,
            showBrand ? s.scrollCentered : s.scrollCompact,
          ]}
        >
          <View style={s.container}>
            <View style={s.header}>
              {showBrand && <Text style={s.brand}>aparta</Text>}
              <Text style={s.title}>{title}</Text>
              <Text style={s.subtitle}>{subtitle}</Text>
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: "center",
  },
  scrollCentered: {
    paddingTop: 24,
    justifyContent: "center",
  },
  scrollCompact: {
    paddingTop: 4,
    justifyContent: "flex-start",
  },
  container: {
    width: "100%",
    maxWidth: 440,
    gap: 18,
  },
  header: { gap: 6 },
  brand: {
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -1.6,
    color: C.dark,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  subtitle: { fontSize: 15, color: C.secondary, lineHeight: 22 },
});
