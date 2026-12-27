import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { snapFeedback } from "../services/feedback";
import { EASE_OUT, project, rubberband } from "./motion";

const OFFSCREEN = 2000;
const DISMISS_RATIO = 0.35;
const SNAP_HAPTIC_DISTANCE = 12;
const ENTER_SPRING = { duration: 300, dampingRatio: 1 } as const;
const FADE_IN = { duration: 200, easing: EASE_OUT } as const;
const FADE_OUT = { duration: 160, easing: EASE_OUT } as const;
const SLIDE_OUT = { duration: 220, easing: EASE_OUT } as const;

export function BottomSheet({
  visible,
  onClose,
  closeLabel,
  docked = true,
  style,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  closeLabel: string;
  docked?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const slides = docked && !reduced;
  const [mounted, setMounted] = useState(visible);
  const height = useSharedValue(0);
  const offset = useSharedValue(OFFSCREEN);
  const shown = useSharedValue(0);
  const dragStart = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  const present = useCallback(
    (measuredHeight: number) => {
      if (slides) {
        const startOffset = Math.min(offset.get(), measuredHeight);
        offset.set(startOffset > 0 ? startOffset : measuredHeight);
        offset.set(withSpring(0, ENTER_SPRING));
      } else {
        offset.set(0);
      }
      shown.set(withTiming(1, FADE_IN));
    },
    [slides, offset, shown],
  );

  const unmount = useCallback(() => {
    height.set(0);
    offset.set(slides ? OFFSCREEN : 0);
    shown.set(0);
    setMounted(false);
  }, [height, offset, shown, slides]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      const currentHeight = height.get();
      if (currentHeight > 0) present(currentHeight);
      return;
    }
    const currentHeight = height.get();
    if (slides && currentHeight > 0 && offset.get() < currentHeight) {
      shown.set(withTiming(0, SLIDE_OUT));
      offset.set(
        withTiming(currentHeight, SLIDE_OUT, (finished) => {
          if (finished) scheduleOnRN(unmount);
        }),
      );
    } else if (shown.get() > 0) {
      shown.set(
        withTiming(0, FADE_OUT, (finished) => {
          if (finished) scheduleOnRN(unmount);
        }),
      );
    } else {
      unmount();
    }
  }, [visible, mounted, slides, present, unmount, offset, shown, height]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.height;
    if (measured <= 0) return;
    const firstMeasure = height.get() === 0;
    height.set(measured);
    if (firstMeasure && visible) present(measured);
  };

  const pan = usePanGesture({
    enabled: docked,
    activeOffsetY: [-10, 10],
    onActivate: () => {
      "worklet";
      cancelAnimation(offset);
      dragStart.set(offset.get());
    },
    onUpdate: (event) => {
      "worklet";
      const next = dragStart.get() + event.translationY;
      offset.set(next >= 0 ? next : rubberband(next, height.get()));
    },
    onDeactivate: (event) => {
      "worklet";
      const sheetHeight = height.get();
      const projected = offset.get() + project(event.velocityY);
      if (projected > sheetHeight * DISMISS_RATIO) {
        shown.set(withTiming(0, SLIDE_OUT));
        offset.set(
          withSpring(
            sheetHeight,
            {
              duration: 300,
              dampingRatio: 1,
              velocity: event.velocityY,
              overshootClamping: true,
            },
            (finished) => {
              if (finished) scheduleOnRN(onClose);
            },
          ),
        );
        return;
      }
      if (Math.abs(offset.get()) > SNAP_HAPTIC_DISTANCE)
        scheduleOnRN(snapFeedback);
      offset.set(
        withSpring(0, {
          duration: 400,
          dampingRatio: 0.8,
          velocity: event.velocityY,
        }),
      );
    },
  });

  const backdropStyle = useAnimatedStyle(() => {
    const sheetHeight = Math.max(height.get(), 1);
    const dragFade = interpolate(
      offset.get(),
      [0, sheetHeight],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity: shown.get() * dragFade };
  });

  const sheetStyle = useAnimatedStyle(() => ({
    opacity: slides ? 1 : shown.get(),
    transform: [
      { translateY: offset.get() },
      {
        scale:
          docked || reduced ? 1 : interpolate(shown.get(), [0, 1], [0.97, 1]),
      },
    ],
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView
        pointerEvents={visible ? "auto" : "none"}
        style={[s.container, docked ? s.docked : s.centered]}
      >
        <Animated.View style={[s.backdrop, backdropStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View
            onLayout={handleLayout}
            style={[style, sheetStyle]}
          >
            {children}
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  docked: { justifyContent: "flex-end" },
  centered: { justifyContent: "center", alignItems: "center", padding: 20 },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(11, 11, 13, 0.45)",
  },
});
