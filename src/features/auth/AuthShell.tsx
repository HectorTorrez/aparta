import { Icon, ProgressFill } from "@/components/ui";
import { router, useNavigation } from "expo-router";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";

const goBack = () => router.back();

export function AuthShell({
  title,
  subtitle,
  stepProgress,
  showBrand = false,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  stepProgress?: number;
  showBrand?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const navigation = useNavigation();
  return (
    <SafeAreaView edges={["top", "bottom"]} style={s.root}>
      {!showBrand && navigation.canGoBack() && (
        <View style={s.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Atrás"
            hitSlop={12}
            onPress={goBack}
            style={({ pressed }) => [s.back, pressed && s.pressed]}
          >
            <Icon name="chevron-back" size={24} color={colors.accent} />
          </Pressable>
        </View>
      )}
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
              <View
                style={s.progressTrack}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: Math.round(stepProgress * 100),
                }}
              >
                <ProgressFill ratio={stepProgress} color={colors.accent} />
              </View>
            )}
            <View style={s.header}>
              {showBrand && <Text style={s.brand}>aparta</Text>}
              <Text style={s.title}>{title}</Text>
              {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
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

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  topBar: {
    height: 36,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  back: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.55 },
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
    paddingTop: 4,
    justifyContent: "flex-start",
  },
  container: {
    width: "100%",
    maxWidth: 440,
    gap: 20,
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
  },
  header: { gap: 4 },
  brand: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -1.4,
    color: C.accent,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.8,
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
