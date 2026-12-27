import type { ReactNode } from "react";
import {
  Pressable,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const TILT_SPRING = { duration: 280, dampingRatio: 0.82 } as const;
const RELEASE_SPRING = { duration: 380, dampingRatio: 0.78 } as const;

export function TiltCard3D({
  children,
  style,
  containerStyle,
  onPress,
  accessibilityLabel,
  maxTilt = 9,
  liftY = 0,
  interactiveDrag = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  maxTilt?: number;
  liftY?: number;
  interactiveDrag?: boolean;
}) {
  const reduced = useReducedMotion();
  const cardW = useSharedValue(320);
  const cardH = useSharedValue(200);
  const rotX = useSharedValue(0);
  const rotY = useSharedValue(0);
  const pressed = useSharedValue(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0) cardW.set(width);
    if (height > 0) cardH.set(height);
  };

  const resetTilt = () => {
    "worklet";
    pressed.set(withSpring(0, RELEASE_SPRING));
    rotX.set(withSpring(0, RELEASE_SPRING));
    rotY.set(withSpring(0, RELEASE_SPRING));
  };

  const pan = usePanGesture({
    enabled: interactiveDrag && !reduced,
    activeOffsetX: [-8, 8],
    failOffsetY: [-10, 10],
    onActivate: () => {
      "worklet";
      pressed.set(withSpring(1, TILT_SPRING));
    },
    onUpdate: (event) => {
      "worklet";
      const w = Math.max(cardW.get(), 1);
      const h = Math.max(cardH.get(), 1);
      const nx = interpolate(event.x, [0, w], [-1, 1], Extrapolation.CLAMP);
      const ny = interpolate(event.y, [0, h], [-1, 1], Extrapolation.CLAMP);
      rotY.set(nx * maxTilt);
      rotX.set(-ny * maxTilt);
    },
    onDeactivate: () => {
      "worklet";
      resetTilt();
    },
  });

  const handlePressIn = (event: GestureResponderEvent) => {
    if (reduced) return;
    const { locationX, locationY } = event.nativeEvent;
    const w = Math.max(cardW.get(), 1);
    const h = Math.max(cardH.get(), 1);
    const nx =
      typeof locationX === "number"
        ? Math.max(-1, Math.min(1, (locationX / w) * 2 - 1))
        : 0;
    const ny =
      typeof locationY === "number"
        ? Math.max(-1, Math.min(1, (locationY / h) * 2 - 1))
        : 0;
    pressed.set(withSpring(1, TILT_SPRING));
    rotY.set(withSpring(nx * maxTilt * 0.75, TILT_SPRING));
    rotX.set(withSpring(-ny * maxTilt * 0.75, TILT_SPRING));
  };

  const handlePressOut = () => {
    if (reduced) return;
    pressed.set(withSpring(0, RELEASE_SPRING));
    rotX.set(withSpring(0, RELEASE_SPRING));
    rotY.set(withSpring(0, RELEASE_SPRING));
  };

  const cardMotion = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { translateY: pressed.get() * liftY },
      { rotateX: `${rotX.get()}deg` },
      { rotateY: `${rotY.get()}deg` },
      { scale: 1 - pressed.get() * 0.015 },
    ],
  }));

  const surface = (
    <Animated.View onLayout={handleLayout} style={[style, cardMotion]}>
      {children}
    </Animated.View>
  );

  return (
    <GestureDetector gesture={pan}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={containerStyle}
      >
        {surface}
      </Pressable>
    </GestureDetector>
  );
}
