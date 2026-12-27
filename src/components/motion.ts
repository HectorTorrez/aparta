import { Easing, cubicBezier } from "react-native-reanimated";

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const EASE_IN_OUT_CSS = cubicBezier(0.77, 0, 0.175, 1);
export const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);

export const PRESS_DURATION = "120ms";
export const STATE_DURATION = "200ms";
export const INDICATOR_DURATION = 220;

export const SPRING_TACTILE = { duration: 240, dampingRatio: 0.85 } as const;
export const SPRING_SETTLE = { duration: 360, dampingRatio: 1 } as const;
export const SPRING_PULSE = { duration: 180, dampingRatio: 0.72 } as const;

export function project(velocity: number, decelerationRate = 0.998) {
  "worklet";
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  "worklet";
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}
