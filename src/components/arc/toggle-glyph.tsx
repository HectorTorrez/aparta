import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from './theme';
import { Icon } from './ui';
import type { ControlIcon } from './tokens';

export function ToggleGlyph({
  icon, selected, size, color, selectedColor, animated = true,
}: {
  icon: ControlIcon;
  selected: boolean;
  size: number;
  color: string;
  selectedColor: string;
  animated?: boolean;
}) {
  const still = useReducedMotion() || !animated;
  const progress = useSharedValue(Number(selected));
  useEffect(() => {
    progress.value = still ? Number(selected) : withTiming(Number(selected), motion.fade);
  }, [progress, selected, still]);
  const outline = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const fill = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <View pointerEvents="none" style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, outline]}>
        <Icon icon={icon} size={size} color={color} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, fill]}>
        <Icon icon={icon} size={size} color={selectedColor} weight="fill" />
      </Animated.View>
    </View>
  );
}
