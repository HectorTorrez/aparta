import { Easing, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

export const snappy: WithSpringConfig = { stiffness: 700, damping: 53, mass: 1 };
export const smooth: WithSpringConfig = { stiffness: 420, damping: 41, mass: 1 };
export const morph: WithSpringConfig = { stiffness: 520, damping: 46, mass: 1 };
export const physical: WithSpringConfig = { stiffness: 450, damping: 34, mass: 1 };

export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const easeInOut = Easing.bezier(0.77, 0, 0.175, 1);

export const fade: WithTimingConfig = { duration: 150, easing: easeOut };
export const crossfade: WithTimingConfig = { duration: 200, easing: easeOut };
export const blend: WithTimingConfig = { duration: 240, easing: easeOut };
export const enter: WithTimingConfig = { duration: 220, easing: easeOut };
export const exit: WithTimingConfig = { duration: 160, easing: easeOut };

export const pressScale = 0.985;
