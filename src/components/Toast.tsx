import { StyleSheet, Text, useWindowDimensions } from "react-native";
import Animated, {
  FadeInUp,
  FadeOutUp,
  ReduceMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToastMessage } from "../state/ToastProvider";
import { C } from "../theme";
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
  if (!toast) return null;
  const isError = toast.tone === "error";
  return (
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
        color={isError ? "#FFD4CE" : "#A6D4A8"}
      />
      <Text style={styles.text}>{toast.message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    zIndex: 100,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.dark,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 16,
    boxShadow: "0 8px 24px rgba(41,45,37,0.22)",
  },
  toastError: {
    backgroundColor: C.danger,
  },
  text: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
    flexShrink: 1,
  },
});
