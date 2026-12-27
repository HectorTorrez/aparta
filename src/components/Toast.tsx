import { Platform, StyleSheet, Text, useWindowDimensions } from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  ReduceMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { useThemedStyles } from "../state/ThemeProvider";
import { useToastMessage } from "../state/ToastProvider";
import { DARK_COLORS, type ThemeColors } from "../theme";
import { EASE_OUT } from "./motion";
import { Icon } from "./ui";

const entering = FadeInUp.duration(220)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);
const exiting = FadeOutUp.duration(180)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

export function Toast() {
  const toast = useToastMessage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  if (!toast) return null;
  const isError = toast.tone === "error";
  const content = (
    <Animated.View
      key={toast.id}
      pointerEvents="none"
      entering={entering}
      exiting={exiting}
      style={[
        styles.toast,
        isError && styles.toastError,
        { maxWidth: width - 32, top: Math.max(insets.top, 12) + 8 },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon
        name={isError ? "alert-circle" : "checkmark-circle"}
        size={20}
        color={isError ? "#FFD4CE" : DARK_COLORS.green}
      />
      <Text style={styles.text}>{toast.message}</Text>
    </Animated.View>
  );
  if (Platform.OS === "ios") {
    return <FullWindowOverlay>{content}</FullWindowOverlay>;
  }
  return content;
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    toast: {
      position: "absolute",
      zIndex: 100,
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: C.toastBg,
      paddingVertical: 13,
      paddingHorizontal: 18,
      borderRadius: 16,
      boxShadow: "0 10px 28px rgba(0, 0, 0, 0.32)",
    },
    toastError: { backgroundColor: C.danger },
    text: {
      color: C.toastText,
      fontSize: 14,
      fontWeight: "600",
      lineHeight: 20,
      flexShrink: 1,
    },
  });
