import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View, type DimensionValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { motion, radius, useTheme } from './theme';

interface ShimmerContextValue {
  progress: SharedValue<number>;
  width: SharedValue<number>;
  root: React.RefObject<HostView | null>;
  enabled: boolean;
  mode: SkeletonAnimation;
}

type HostView = ComponentRef<typeof View>;

const ShimmerContext = createContext<ShimmerContextValue | null>(null);

export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';

const BAND = 160;
const SWEEP_MS = 1200;
const REST_MS = 600;
const PULSE_MS = 1000;
const DRIFT = Easing.bezier(0.45, 0, 0.55, 1);

function useShimmerDriver(active: boolean, mode: SkeletonAnimation) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const enabled = active && !reduced && mode !== 'none';
  useEffect(() => {
    if (!enabled) {
      cancelAnimation(progress);
      progress.value = withTiming(0, motion.fade);
      return;
    }
    progress.value = 0;
    progress.value =
      mode === 'pulse'
        ? withRepeat(withTiming(1, { duration: PULSE_MS, easing: DRIFT }), -1, true)
        : withRepeat(
            withSequence(withTiming(1, { duration: SWEEP_MS, easing: DRIFT }), withDelay(REST_MS, withTiming(0, { duration: 0 }))),
            -1,
          );
    return () => cancelAnimation(progress);
  }, [enabled, mode]);
  return { progress, enabled };
}

export interface SkeletonBlockProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBlock({ width = '100%', height = 12, radius: r, style }: SkeletonBlockProps) {
  const corner = r ?? (height <= 16 ? height / 2 : radius.xs);
  const { colors, scheme } = useTheme();
  const ctx = useContext(ShimmerContext);
  const ref = useRef<HostView>(null);
  const gradientId = `arc-shimmer-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const x = useSharedValue(0);
  const w = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    w.value = e.nativeEvent.layout.width;
    const root = ctx?.root.current;
    if (root && ref.current) {
      ref.current.measureLayout(
        root,
        (left: number) => {
          x.value = left;
        },
        () => {},
      );
    }
  };

  const mode = ctx?.mode ?? 'none';
  const progress = ctx?.progress;
  const groupWidth = ctx?.width;
  const band = useAnimatedStyle(() => {
    if (!progress || !groupWidth) return { opacity: 0 };
    const travel = groupWidth.value + BAND * 2;
    return { opacity: 1, transform: [{ translateX: progress.value * travel - BAND - x.value }] };
  });
  const breathe = useAnimatedStyle(() => ({ opacity: mode === 'pulse' && progress ? 1 - 0.45 * progress.value : 1 }));

  const highlight = scheme === 'dark' ? colors.controlTrack : colors.surface;
  const highlightOpacity = scheme === 'dark' ? 0.35 : 0.8;

  return (
    <Animated.View
      ref={ref}
      onLayout={onLayout}
      style={[{ width, height, borderRadius: corner, backgroundColor: colors.border, overflow: 'hidden' }, style, breathe]}
    >
      {ctx?.enabled && mode === 'shimmer' ? (
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: BAND }, band]} pointerEvents="none">
          <Svg width={BAND} height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={highlight} stopOpacity={0} />
                <Stop offset="0.5" stopColor={highlight} stopOpacity={highlightOpacity} />
                <Stop offset="1" stopColor={highlight} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={BAND} height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

export function SkeletonCircle({
  size = 36,
  style,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <SkeletonBlock width={size} height={size} radius={size / 2} style={style} />;
}

export function SkeletonText({
  lines = 2,
  lineHeight = 20,
  barHeight = 10,
  lastWidth = '62%',
  style,
}: {
  lines?: number;

  lineHeight?: number;

  barHeight?: number;

  lastWidth?: DimensionValue;

  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={style}>
      {Array.from({ length: lines }, (_, i) => (
        <View key={i} style={{ height: lineHeight, justifyContent: 'center' }}>
          <SkeletonBlock height={barHeight} width={i === lines - 1 && lines > 1 ? lastWidth : '100%'} />
        </View>
      ))}
    </View>
  );
}

export interface SkeletonProps {
  loading: boolean;
  placeholder: ReactNode;
  children?: ReactNode;
  loadingLabel?: string;
  animation?: SkeletonAnimation | false;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ loading, placeholder, children, loadingLabel = 'Cargando', animation = 'shimmer', style }: SkeletonProps) {
  const reduced = useReducedMotion();
  const root = useRef<HostView>(null);
  const width = useSharedValue(0);
  const mode: SkeletonAnimation = animation === false ? 'none' : animation;
  const { progress, enabled } = useShimmerDriver(loading, mode);

  const t = useSharedValue(loading ? 0 : 1);
  const h = useSharedValue(0);
  const [heights, setHeights] = useState<{ ph: number; content: number }>({ ph: 0, content: 0 });
  const measuredOnce = useRef(false);

  useEffect(() => {
    t.value = reduced ? (loading ? 0 : 1) : withTiming(loading ? 0 : 1, motion.crossfade);
  }, [loading, reduced]);

  useEffect(() => {
    const target = loading ? heights.ph : heights.content;
    if (!target) return;
    if (!measuredOnce.current || reduced) {
      measuredOnce.current = true;
      h.value = target;
    } else {
      h.value = withSpring(target, motion.smooth);
    }
  }, [loading, heights.ph, heights.content, reduced]);

  const container = useAnimatedStyle(() => (h.value > 0 ? { height: h.value } : {}));
  const under = { position: 'absolute', left: 0, right: 0, top: 0 } as const;
  const phStyle = useAnimatedStyle(() => ({ opacity: 1 - t.value }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: t.value }));

  return (
    <ShimmerContext.Provider value={{ progress, width, root, enabled, mode }}>
      <Animated.View
        ref={root}
        onLayout={e => {
          width.value = e.nativeEvent.layout.width;
        }}
        style={[{ overflow: 'hidden' }, style, container]}
        accessibilityState={{ busy: loading }}
      >
        <Animated.View
          pointerEvents="none"
          accessible={loading}
          accessibilityLabel={loadingLabel}
          importantForAccessibility={loading ? 'yes' : 'no-hide-descendants'}
          onLayout={e => {
            const v = e.nativeEvent.layout.height;
            setHeights(s => (s.ph === v ? s : { ...s, ph: v }));
          }}
          style={[loading ? null : under, phStyle]}
        >
          {placeholder}
        </Animated.View>
        <Animated.View
          pointerEvents={loading ? 'none' : 'auto'}
          importantForAccessibility={loading ? 'no-hide-descendants' : 'auto'}
          onLayout={e => {
            const v = e.nativeEvent.layout.height;
            setHeights(s => (s.content === v ? s : { ...s, content: v }));
          }}
          style={[loading ? under : null, contentStyle]}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </ShimmerContext.Provider>
  );
}
