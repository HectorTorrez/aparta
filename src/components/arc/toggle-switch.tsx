import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { thumbShadow } from './thumb';
import { controlHeight, motion, useTheme } from './theme';
import { Text } from './ui';
import { selectionFeedback } from '../../services/feedback';

export interface ToggleSwitchProps {
  value?: boolean;
  defaultValue?: boolean;
  onValueChange?: (value: boolean) => void;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  label?: string;
  description?: string;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

const SIZES = {
  lg: { width: 60, height: 36, pad: 2 },
  md: { width: 52, height: 32, pad: 2 },
  sm: { width: 40, height: 24, pad: 2 },
};

function luminance(hex: string) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

const GRIP = 4;

export function ToggleSwitch({
  value: controlled,
  defaultValue = false,
  onChange,
  onValueChange = onChange,
  disabled,
  size = 'md',
  accessibilityLabel,
  accessibilityHint,
  label,
  description,
  animated = true,
  style,
}: ToggleSwitchProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion() || !animated;
  const [internal, setInternal] = useState(defaultValue);
  const value = controlled ?? internal;
  const { width, height, pad } = SIZES[size];
  const thumb = height - pad * 2;
  const travel = width - pad * 2 - thumb;

  const progress = useSharedValue(value ? 1 : 0);
  const pressed = useSharedValue(0);
  const target = useSharedValue(value ? 1 : 0);
  const start = useSharedValue(0);

  const latest = useRef(value);
  const check = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (check.current && clearTimeout(check.current)), []);

  useEffect(() => {
    const to = value ? 1 : 0;
    latest.current = value;
    if (target.value === to) return;
    target.value = to;
    progress.value = reduced ? to : withSpring(to, motion.snappy);
  }, [value, reduced, progress, target]);

  const commit = useCallback(
    (next: boolean) => {
      selectionFeedback();
      if (controlled === undefined) setInternal(next);
      onValueChange?.(next);
      if (controlled === undefined) return;
      if (check.current) clearTimeout(check.current);
      check.current = setTimeout(() => {
        const to = latest.current ? 1 : 0;
        if (target.value === to) return;
        target.value = to;
        progress.value = reduced ? to : withSpring(to, motion.snappy);
      }, 160);
    },
    [controlled, onValueChange, reduced, progress, target],
  );

  const settle = (to: number, velocity: number) => {
    'worklet';
    progress.value = reduced ? to : withSpring(to, { ...motion.snappy, velocity, overshootClamping: true });
    if (to !== target.value) {
      target.value = to;
      scheduleOnRN(commit, to === 1);
    }
  };

  const grip = () => {
    'worklet';
    if (!reduced) pressed.value = withSpring(1, motion.snappy);
  };
  const letGo = () => {
    'worklet';
    pressed.value = reduced ? 0 : withSpring(0, motion.snappy);
  };

  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    hitSlop: { vertical: Math.max(6, (44 - height) / 2), horizontal: 4 },
    onBegin: () => {
      'worklet';
      grip();
    },
    onActivate: () => {
      'worklet';
      start.value = progress.value;
    },
    onUpdate: e => {
      'worklet';
      progress.value = Math.min(1, Math.max(0, start.value + e.translationX / travel));
    },
    onDeactivate: e => {
      'worklet';
      const v = e.velocityX;
      const to = v > 280 ? 1 : v < -280 ? 0 : progress.value > 0.5 ? 1 : 0;
      settle(to, v / Math.max(1, travel));
    },
    onFinalize: () => {
      'worklet';
      letGo();
    },
  });

  const tap = useTapGesture({
    enabled: !disabled,
    maxDistance: 12,
    hitSlop: { vertical: Math.max(6, (44 - height) / 2), horizontal: 4 },
    onBegin: () => {
      'worklet';
      grip();
    },
    onActivate: () => {
      'worklet';
      settle(target.value === 1 ? 0 : 1, 0);
    },
    onFinalize: () => {
      'worklet';
      letGo();
    },
  });

  const gesture = useExclusiveGestures(pan, tap);

  const paleAccent = luminance(colors.controlOn) > 0.6;
  const thumbOn = paleAccent ? colors.controlGlyph : colors.controlThumb;
  const trackOff = colors.controlTrack;
  const trackOn = colors.controlOn;
  const thumbOff = colors.controlThumb;

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [trackOff, trackOn]),
  }));
  const thumbStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const longer = GRIP * pressed.value;
    return {
      width: thumb + longer,
      transform: [{ translateX: p * (travel - longer) }],
      backgroundColor: interpolateColor(p, [0, 1], [thumbOff, thumbOn]),
    };
  });

  const toggle = () => {
    if (disabled) return;
    const next = !value;
    target.value = next ? 1 : 0;
    progress.value = reduced ? target.value : withSpring(target.value, motion.snappy);
    commit(next);
  };

  const name = accessibilityLabel ?? label ?? 'Interruptor';

  const control = (
    <View
      accessible
      accessibilityRole="switch"
      accessibilityLabel={name}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={e => e.nativeEvent.actionName === 'activate' && toggle()}
      style={label ? undefined : [{ opacity: disabled ? 0.4 : 1 }, style]}
    >
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ width, height, borderRadius: height / 2, padding: pad }, trackStyle]}>
          <View style={{ flex: 1 }}>
            <Animated.View
              style={[
                {
                  height: thumb,
                  borderRadius: thumb / 2,
                  boxShadow: thumbShadow(scheme === 'dark'),
                },
                thumbStyle,
              ]}
            />
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  );

  if (!label) return control;

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', minHeight: controlHeight[size], gap: 16, opacity: disabled ? 0.4 : 1 }, style]}>
      <Pressable
        disabled={disabled}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPressIn={grip}
        onPressOut={letGo}
        onPress={toggle}
        style={{ flex: 1, minHeight: controlHeight[size], justifyContent: 'center', paddingVertical: description ? 8 : 0 }}
      >
        <Text>{label}</Text>
        {description ? (
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
            {description}
          </Text>
        ) : null}
      </Pressable>
      {control}
    </View>
  );
}
