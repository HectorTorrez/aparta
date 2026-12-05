import { ProgressFill } from "@/components/ui";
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
import { C, commonStyles } from "../../theme";

export function AuthShell({
  title,
  subtitle,
  eyebrow,
  stepProgress,
  showBrand = false,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
  stepProgress?: number;
  showBrand?: boolean;
  footer?: ReactNode;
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
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            s.scroll,
            showBrand ? s.scrollCentered : s.scrollCompact,
          ]}
        >
          <View style={s.container}>
            {typeof stepProgress === "number" && (
              <View style={s.progressTrack}>
                <ProgressFill ratio={stepProgress} color={C.accent} />
              </View>
            )}
            <View style={s.header}>
              {showBrand && <Text style={s.brand}>aparta</Text>}
              {eyebrow && <Text style={commonStyles.eyebrow}>{eyebrow}</Text>}
              <Text style={s.title}>{title}</Text>
              <Text style={s.subtitle}>{subtitle}</Text>
            </View>
            {children}
          </View>
        </ScrollView>
        {footer && (
          <View style={s.footer}>
            <View style={s.footerInner}>{footer}</View>
          </View>
        )}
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
    paddingBottom: 24,
    alignItems: "center",
  },
  scrollCentered: {
    paddingTop: 24,
    justifyContent: "center",
  },
  scrollCompact: {
    paddingTop: 6,
    justifyContent: "flex-start",
  },
  container: {
    width: "100%",
    maxWidth: 440,
    gap: 24,
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
  },
  header: { gap: 6 },
  brand: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -1.4,
    color: C.accent,
    marginBottom: 4,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -1,
    color: C.dark,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: C.secondary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: "center",
  },
  footerInner: { width: "100%", maxWidth: 440 },
});
