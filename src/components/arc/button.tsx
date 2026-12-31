import { ToggleGlyph } from './toggle-glyph';
import { radius } from './theme';
import { actionSize, hitSlopFor, type ControlIcon } from './tokens';
import { Icon as ArcIcon } from './ui';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, AccessibilityInfo, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { arriving, leaving, LIVE_MS, SWAP_MS } from './rolling-number';
import { Spinner } from './spinner';
import { motion, useTheme, type ThemeColors } from './theme';

const WEB_DEPS = <T,>(deps: T[]) => (Platform.OS === 'web' ? deps : undefined);

export type ButtonVariant = 'primary' | 'secondary' | 'tinted' | 'ghost';
export type ButtonTone = 'accent' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonState = 'idle' | 'loading' | 'success';

type PressResult = void | Promise<unknown>;

interface SharedProps {
  onPress?: () => PressResult;
  variant?: ButtonVariant;
  tone?: ButtonTone;
  size?: ButtonSize;
  state?: ButtonState;
  successDuration?: number;
  minLoading?: number;
  onStateChange?: (state: ButtonState) => void;
  successAnnouncement?: string;
  disabled?: boolean;
  animated?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

export interface ButtonProps extends SharedProps {
  label: string;
  icon?: ControlIcon;
  trailingIcon?: ControlIcon;
  loadingLabel?: string;
  successLabel?: string;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export interface IconButtonProps extends SharedProps {
  icon: ControlIcon;
  accessibilityLabel: string;
  selected?: boolean;
  selectedIcon?: ControlIcon;
  selectedColor?: string;
  shape?: 'circle' | 'rounded';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedPath = Animated.createAnimatedComponent(Path);

function alpha(hex: string, a: number) {
  const h = hex.replace('#', '');
  const n = parseInt(
    h.length === 3
      ? h
          .split('')
          .map(c => c + c)
          .join('')
      : h.slice(0, 6),
    16,
  );
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function buttonPalette(colors: ThemeColors, dark: boolean, variant: ButtonVariant, tone: ButtonTone) {
  const danger = tone === 'danger';
  const base = danger ? colors.danger : colors.accent;
  const on = danger ? colors.controlThumb : colors.accentForeground;
  const soft = danger ? alpha(base, dark ? 0.18 : 0.1) : colors.accentSoft;
  switch (variant) {
    case 'primary':
      return { bg: base, fg: on, border: base, press: alpha(colors.shadow, dark ? 0.2 : 0.12) };
    case 'secondary':
      return {
        bg: colors.surface,
        fg: danger ? colors.danger : colors.foreground,
        border: colors.border,
        press: alpha(colors.foreground, dark ? 0.08 : 0.04),
      };
    case 'tinted':
      return { bg: soft, fg: base, border: 'transparent', press: alpha(base, dark ? 0.12 : 0.08) };
    case 'ghost':
      return { bg: alpha(base, 0), fg: base, border: 'transparent', press: alpha(base, dark ? 0.14 : 0.08) };
  }
}

function useAsyncPress({
  onPress,
  state: controlled,
  successDuration = 1600,
  minLoading = 480,
  onStateChange,
  successAnnouncement,
}: Pick<SharedProps, 'onPress' | 'state' | 'successDuration' | 'minLoading' | 'onStateChange' | 'successAnnouncement'>) {
  const [internal, setInternal] = useState<ButtonState>('idle');
  const state = controlled ?? internal;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const set = useCallback(
    (next: ButtonState) => {
      if (!mounted.current) return;
      if (controlled === undefined) setInternal(next);
      onStateChange?.(next);
    },
    [controlled, onStateChange],
  );

  const press = useCallback(() => {
    if (state !== 'idle') return;
    const result = onPress?.();
    if (!result || typeof (result as Promise<unknown>).then !== 'function') return;
    const started = Date.now();
    set('loading');
    const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
    (result as Promise<unknown>).then(
      () =>
        later(
          () => {
            set('success');
            if (Number.isFinite(successDuration)) later(() => set('idle'), successDuration);
          },
          Math.max(0, minLoading - (Date.now() - started)),
        ),
      () =>
        later(
          () => {
            set('idle');
          },
          Math.max(0, minLoading - (Date.now() - started)),
        ),
    );
  }, [state, onPress, set, successDuration, minLoading]);

  const prev = useRef(state);
  useEffect(() => {
    if (prev.current === state) return;
    prev.current = state;
    if (state === 'success') {
      AccessibilityInfo.announceForAccessibility(successAnnouncement ?? 'Listo');
    }
  }, [state, successAnnouncement]);

  return { state, press };
}

export function usePressFeedback(enabled: boolean, animated: boolean) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const fill = useSharedValue(0);
  const onPressIn = () => {
    if (!enabled) return;
    if (animated && !reduced) scale.value = withSpring(motion.pressScale, motion.snappy);
    else fill.value = 1;
  };
  const onPressOut = () => {
    scale.value = animated && !reduced ? withSpring(1, motion.snappy) : 1;
    fill.value = 0;
  };
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.value }));
  return { onPressIn, onPressOut, scaleStyle, fillStyle };
}

const asColor = (color: unknown) => (typeof color === 'string' ? color : undefined);

function useSurfaceStyle(bg: string, border: string, disabled: boolean, animated: boolean) {
  const dim = useSharedValue(disabled ? 0.4 : 1);
  useEffect(() => {
    dim.value = animated ? withTiming(disabled ? 0.4 : 1, motion.fade) : disabled ? 0.4 : 1;
  }, [disabled, animated, dim]);
  return useAnimatedStyle(
    () => ({
      backgroundColor: animated ? withTiming(bg, motion.blend) : bg,
      borderColor: animated ? withTiming(border, motion.blend) : border,
      opacity: dim.value,
    }),
    WEB_DEPS([bg, border, animated]),
  );
}

export function Button({
  label,
  icon,
  trailingIcon: Trailing,
  loadingLabel,
  successLabel,
  fullWidth,
  onPress,
  variant = 'primary',
  tone = 'accent',
  size = 'md',
  state: controlled,
  successDuration,
  minLoading,
  onStateChange,
  successAnnouncement,
  disabled = false,
  animated = true,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const move = animated && !reduced;
  const dims = actionSize[size];
  const p = buttonPalette(colors, scheme === 'dark', variant, tone);
  const { state, press } = useAsyncPress({
    onPress,
    state: controlled,
    successDuration,
    minLoading,
    onStateChange,
    successAnnouncement: successAnnouncement ?? successLabel,
  });
  const busy = state !== 'idle';
  const enabled = !disabled && !busy;
  const feedback = usePressFeedback(enabled, animated);
  const [focused, setFocused] = useState(false);

  const text = state === 'loading' ? (loadingLabel ?? label) : state === 'success' ? (successLabel ?? label) : label;
  const content = { state, text, icon, trailing: state === 'idle' ? Trailing : undefined, fg: p.fg };
  const contentKey = `${state}|${text}|${icon ? 'i' : ''}|${content.trailing ? 't' : ''}`;

  const probe = useRef<ComponentRef<typeof View>>(null);
  const [firstWidth, setFirstWidth] = useState(0);
  useLayoutEffect(() => {
    if (!fullWidth) setFirstWidth(Math.ceil(probe.current?.getBoundingClientRect().width ?? 0));
  }, [fullWidth]);
  const width = useSharedValue(0);
  const placed = useRef(false);
  const onMeasure = (w: number) => {
    if (fullWidth) return;
    const target = Math.ceil(w);
    width.value = placed.current && move ? withSpring(target, motion.morph) : target;
    placed.current = true;
  };
  const frame = variant === 'secondary' ? 2 : 0;
  const sized = useAnimatedStyle(() => (fullWidth || width.value === 0 ? {} : { width: width.value + dims.pad * 2 + frame }));
  const surface = useSurfaceStyle(p.bg, p.border, disabled, move);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !enabled, busy: state === 'loading' }}
      accessibilityValue={state === 'success' ? { text: successLabel ?? 'Listo' } : undefined}
      disabled={!enabled}
      onFocus={event => {
        const target = event.currentTarget as { matches?: (selector: string) => boolean };
        setFocused(Platform.OS !== 'web' || (target.matches?.(':focus-visible') ?? true));
      }}
      onBlur={() => setFocused(false)}
      onPress={press}
      onPressIn={feedback.onPressIn}
      onPressOut={feedback.onPressOut}
      hitSlop={hitSlopFor(dims.height)}
      style={[
        {
          ...(focused && enabled ? { outlineWidth: 2, outlineOffset: 2, outlineColor: colors.accentSoft } : {}),
          height: dims.height,
          width: fullWidth || !firstWidth ? undefined : firstWidth + dims.pad * 2 + frame,
          paddingHorizontal: dims.pad,
          borderRadius: radius.pill,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderCurve: 'continuous',
          alignSelf: fullWidth ? 'stretch' : undefined,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
        surface,
        feedback.scaleStyle,
        sized,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: p.press }, feedback.fillStyle]}
      />
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, width: 1000, flexDirection: 'row', opacity: 0 }}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <View ref={probe} key={contentKey} onLayout={e => onMeasure(e.nativeEvent.layout.width)}>
          <Row {...content} dims={dims} measure />
        </View>
      </View>
      <Crossfade id={contentKey} animated={move} inset={fullWidth ? dims.pad : undefined}>
        <Row {...content} dims={dims} animate={move} />
      </Crossfade>
    </AnimatedPressable>
  );
}

export function IconButton({
  icon,
  accessibilityLabel,
  selected,
  selectedIcon,
  selectedColor,
  shape = 'circle',
  onPress,
  variant = 'secondary',
  tone = 'accent',
  size = 'md',
  state: controlled,
  successDuration = 1200,
  minLoading,
  onStateChange,
  successAnnouncement,
  disabled = false,
  animated = true,
  accessibilityHint,
  style,
}: IconButtonProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const dims = actionSize[size];
  const p = buttonPalette(colors, scheme === 'dark', variant, tone);
  const { state, press } = useAsyncPress({ onPress, state: controlled, successDuration, minLoading, onStateChange, successAnnouncement });
  const enabled = !disabled && state === 'idle';
  const feedback = usePressFeedback(enabled, animated);
  const [focused, setFocused] = useState(false);
  const own = StyleSheet.flatten(style);
  const surface = useSurfaceStyle(asColor(own?.backgroundColor) ?? p.bg, asColor(own?.borderColor) ?? p.border, disabled, animated && !reduced);
  const glyph = dims.glyph + 2;
  const I = selected && selectedIcon ? selectedIcon : icon;
  const toggleWeight = selected !== undefined && !selectedIcon;
  const key = state === 'idle' ? `idle|${!toggleWeight && selected ? 's' : ''}|${I}` : state;
  const tint = selected && selectedColor ? selectedColor : p.fg;

  return (
    <AnimatedPressable
      accessibilityRole={selected === undefined ? 'button' : 'togglebutton'}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !enabled, busy: state === 'loading', ...(selected === undefined ? {} : { checked: selected }) }}
      disabled={!enabled}
      onFocus={event => {
        const target = event.currentTarget as { matches?: (selector: string) => boolean };
        setFocused(Platform.OS !== 'web' || (target.matches?.(':focus-visible') ?? true));
      }}
      onBlur={() => setFocused(false)}
      onPress={press}
      onPressIn={feedback.onPressIn}
      onPressOut={feedback.onPressOut}
      hitSlop={hitSlopFor(dims.height)}
      style={[
        {
          width: dims.height,
          ...(focused && enabled ? { outlineWidth: 2, outlineOffset: 2, outlineColor: colors.accentSoft } : {}),
          height: dims.height,
          borderRadius: shape === 'circle' ? dims.height / 2 : dims.radius,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
        surface,
        feedback.scaleStyle,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: p.press }, feedback.fillStyle]}
      />
      <Crossfade id={key} animated={animated && !reduced}>
        {state === 'loading' ? (
          <Spinner size={dims.glyph} color={p.fg} accessibilityLabel="Cargando" />
        ) : state === 'success' ? (
          <Tick size={glyph} color={p.fg} animated={animated && !reduced} />
        ) : toggleWeight ? (
          <ToggleGlyph icon={icon} size={glyph} color={p.fg} selectedColor={selectedColor ?? p.fg} selected={selected} animated={animated} />
        ) : (
          <ArcIcon icon={I} size={glyph} color={tint} weight={selected ? 'fill' : 'regular'} />
        )}
      </Crossfade>
    </AnimatedPressable>
  );
}

function Row({
  state,
  text,
  icon: Lead,
  trailing: Trailing,
  fg,
  dims,
  measure,
  animate = true,
}: {
  animate?: boolean;
  state: ButtonState;
  text: string;
  icon?: ControlIcon;
  trailing?: ControlIcon;
  fg: string;
  dims: (typeof actionSize)[ButtonSize];
  measure?: boolean;
}) {
  const g = dims.glyph;
  const lead =
    state === 'loading' ? (
      measure ? (
        <View style={{ width: g, height: g }} />
      ) : (
        <Spinner size={g} color={fg} accessibilityLabel="Cargando" />
      )
    ) : state === 'success' ? (
      measure ? (
        <View style={{ width: g, height: g }} />
      ) : (
        <Tick size={g} color={fg} animated={animate} />
      )
    ) : Lead ? (
      <ArcIcon icon={Lead} size={g} color={fg} />
    ) : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: dims.gap, maxWidth: '100%' }}>
      {lead}
      <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.5} style={[dims.text, { color: fg, flexShrink: 1 }]}>
        {text}
      </Animated.Text>
      {Trailing ? <ArcIcon icon={Trailing} size={g} color={fg} /> : null}
    </View>
  );
}

const CHECK = 'M5 12.5l4.6 4.5L19 7.5';
const CHECK_LEN = 21;

export function Tick({
  size = 18,
  color,
  animated = true,
  strokeWidth = 2.2,
}: {
  size?: number;

  color: string;

  animated?: boolean;

  strokeWidth?: number;
}) {
  const draw = useSharedValue(animated ? 0 : 1);
  useEffect(() => {
    if (animated) draw.value = withDelay(40, withTiming(1, motion.crossfade));
  }, [animated, draw]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LEN * (1 - draw.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <AnimatedPath
        d={CHECK}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={CHECK_LEN}
        fill="none"
        animatedProps={props}
      />
    </Svg>
  );
}

function Crossfade({ id, children, animated, inset }: { id: string; children: ReactNode; animated: boolean; inset?: number }) {
  const last = useRef({ id, node: children, turn: 0, at: 0, still: true });
  const [old, setOld] = useState<{ turn: number; node: ReactNode } | null>(null);
  if (last.current.id !== id) {
    const prev = last.current;
    const at = Date.now();
    const still = !animated || at - prev.at < LIVE_MS;
    last.current = { id, node: children, turn: prev.turn + 1, at, still };
    setOld(still ? null : { turn: prev.turn, node: prev.node });
  } else last.current.node = children;
  const drop = useCallback((gone: number) => setOld(o => (o?.turn === gone ? null : o)), []);
  const { turn, still } = last.current;
  return [
    old ? (
      <Layer key={old.turn} turn={old.turn} current={false} still inset={inset} onGone={drop}>
        {old.node}
      </Layer>
    ) : null,
    <Layer key={turn} turn={turn} current still={still} inset={inset} onGone={drop}>
      {children}
    </Layer>,
  ];
}

const SWAP = { duration: SWAP_MS, easing: Easing.linear };

function Layer({
  turn,
  current,
  still,
  inset = -400,
  onGone,
  children,
}: {
  turn: number;
  current: boolean;
  still: boolean;
  inset?: number;
  onGone: (turn: number) => void;
  children: ReactNode;
}) {
  const come = useSharedValue(still ? 1 : 0);
  const go = useSharedValue(0);
  useEffect(() => {
    if (current) come.value = withTiming(1, SWAP);
    else go.value = withTiming(1, SWAP, f => f && scheduleOnRN(onGone, turn));
  }, [current, come, go, turn, onGone]);
  const style = useAnimatedStyle(() => ({ opacity: arriving(come.value) * leaving(go.value) }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top: 0, bottom: 0, left: inset, right: inset, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      {children}
    </Animated.View>
  );
}
