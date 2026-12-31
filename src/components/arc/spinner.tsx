import { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { motion, useTheme } from './theme';

export type SpinnerVariant = 'spokes' | 'ring' | 'dots';
export type SpinnerSize = 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  variant?: SpinnerVariant;
  size?: SpinnerSize | number;
  tone?: 'neutral' | 'accent' | 'danger';
  color?: string;
  trackColor?: string;
  animating?: boolean;
  delay?: number;
  hidesWhenStopped?: boolean;
  animated?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const SIZES: Record<SpinnerSize, number> = { sm: 16, md: 20, lg: 32 };
const SPOKE_PERIOD = 960;
const RING_CYCLE = 1050;
const RING_CYCLES = 4;
const ARC_MIN = 0.06;
const ARC_MAX = 0.81;
const DOTS_PERIOD = 1080;
const SPOKES = 8;

export function Spinner({
  variant = 'spokes',
  size = 'md',
  tone,
  color,
  trackColor,
  animating = true,
  delay = 0,
  hidesWhenStopped = true,
  animated = true,
  accessibilityLabel = 'Cargando',
  style,
}: SpinnerProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const px = typeof size === 'number' ? size : SIZES[size];
  const tint = color ?? (tone && tone !== 'neutral' ? colors[tone] : variant === 'ring' ? colors.foreground : colors.textSecondary);

  const presence = useSharedValue(animating || !hidesWhenStopped ? (delay > 0 && animating ? 0 : 1) : 0);
  const t = useSharedValue(0);
  const [running, setRunning] = useState(animating);

  useEffect(() => {
    if (animating) {
      setRunning(true);
      presence.value = delay > 0 ? withDelay(delay, withTiming(1, motion.fade)) : withTiming(1, motion.fade);
    } else {
      presence.value = hidesWhenStopped ? withTiming(0, motion.exit) : 1;
      const id = setTimeout(() => setRunning(false), motion.exit.duration ?? 160);
      return () => clearTimeout(id);
    }
  }, [animating, delay, hidesWhenStopped, presence]);

  useEffect(() => {
    cancelAnimation(t);
    if (!running || !animated || reduced) {
      t.value = -1;
      return;
    }
    const period = variant === 'spokes' ? SPOKE_PERIOD : variant === 'ring' ? RING_CYCLE * RING_CYCLES : DOTS_PERIOD;
    const end = variant === 'spokes' ? SPOKES : variant === 'ring' ? RING_CYCLES : 1;
    t.value = 0;
    t.value = withRepeat(withTiming(end, { duration: period, easing: Easing.linear }), -1, false);
    return () => {
      cancelAnimation(t);
    };
  }, [running, animated, reduced, variant, t]);

  const outer = useAnimatedStyle(() => ({ opacity: presence.value }));

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: animating }}
      style={[{ alignItems: 'center', justifyContent: 'center' }, style, outer]}
    >
      {variant === 'spokes' ? <Spokes size={px} color={tint} t={t} /> : null}
      {variant === 'ring' ? <Ring size={px} color={tint} track={trackColor} t={t} /> : null}
      {variant === 'dots' ? <Dots size={px} color={tint} t={t} /> : null}
    </Animated.View>
  );
}

const AnimatedLine = Animated.createAnimatedComponent(Line);
const SPOKE_MIN = 0.16;
const SPOKE_RISE = 0.7;

function Spokes({ size, color, t }: { size: number; color: string; t: SharedValue<number> }) {
  const stroke = size >= 28 ? 2 : 2.4;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {Array.from({ length: SPOKES }, (_, k) => (
        <Spoke key={k} index={k} color={color} stroke={stroke} t={t} />
      ))}
    </Svg>
  );
}

function Spoke({ index, color, stroke, t }: { index: number; color: string; stroke: number; t: SharedValue<number> }) {
  const a = (index * 2 * Math.PI) / SPOKES;
  const s = Math.sin(a);
  const c = -Math.cos(a);
  const props = useAnimatedProps(() => {
    const behind = (((t.value - index) % SPOKES) + SPOKES) % SPOKES;
    const tail = SPOKE_MIN + (1 - SPOKE_MIN) * (1 - behind / (SPOKES - SPOKE_RISE));
    const rise = (behind - (SPOKES - SPOKE_RISE)) / SPOKE_RISE;
    return { strokeOpacity: behind < SPOKES - SPOKE_RISE ? tail : SPOKE_MIN + (1 - SPOKE_MIN) * rise };
  });
  return (
    <AnimatedLine
      x1={12 + s * 5.6}
      y1={12 + c * 5.6}
      x2={12 + s * 10.4}
      y2={12 + c * 10.4}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      animatedProps={props}
    />
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function ease(x: number) {
  'worklet';
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function Ring({ size, color, track, t }: { size: number; color: string; track?: string; t: SharedValue<number> }) {
  const stroke = size >= 28 ? 2 : 2.4;
  const r = 12 - stroke / 2 - 1.2;
  const c = 2 * Math.PI * r;
  const spin = useAnimatedStyle(() => {
    if (t.value < 0) return { transform: [{ rotate: '-90deg' }] };
    const k = Math.floor(t.value);
    const p = t.value - k;
    const tail = p < 0.5 ? 0 : (ARC_MAX - ARC_MIN) * ease((p - 0.5) / 0.5);
    const turns = k * (ARC_MAX - ARC_MIN) + tail + t.value / RING_CYCLES;
    return { transform: [{ rotate: `${turns * 360 - 90}deg` }] };
  });
  const arc = useAnimatedProps(() => {
    if (t.value < 0) return { strokeDashoffset: c * (1 - 0.28) };
    const p = t.value - Math.floor(t.value);
    const len = p < 0.5 ? ARC_MIN + (ARC_MAX - ARC_MIN) * ease(p / 0.5) : ARC_MAX - (ARC_MAX - ARC_MIN) * ease((p - 0.5) / 0.5);
    return { strokeDashoffset: c * (1 - len) };
  });
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute' }}>
        <Circle cx={12} cy={12} r={r} stroke={track ?? color} strokeOpacity={track ? 1 : 0.16} strokeWidth={stroke} fill="none" />
      </Svg>
      <Animated.View style={[{ width: size, height: size }, spin]}>
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <AnimatedCircle
            cx={12}
            cy={12}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            fill="none"
            animatedProps={arc}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

function Dots({ size, color, t }: { size: number; color: string; t: SharedValue<number> }) {
  const d = size >= 28 ? 8 : size >= 18 ? 6 : 4;
  return (
    <View style={{ height: size, flexDirection: 'row', alignItems: 'center', gap: d >= 8 ? 6 : 4 }}>
      {[0, 1, 2].map(i => (
        <Dot key={i} index={i} d={d} color={color} t={t} />
      ))}
    </View>
  );
}

function Dot({ index, d, color, t }: { index: number; d: number; color: string; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    if (t.value < 0) return { opacity: 1 };
    const p = (((t.value - index * 0.2) % 1) + 1) % 1;
    const bump = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) : 0;
    return { opacity: 0.3 + 0.7 * bump };
  });
  return <Animated.View style={[{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }, style]} />;
}
