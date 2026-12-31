import { Icon, type IconName } from './ui';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Text as RNText, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';


import { fonts, motion, type as typeScale, useTheme, type ThemeColors } from './theme';

export type BadgeTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';
export type BadgeVariant = 'soft' | 'outline' | 'solid';

function alpha(hex: string, a: number) {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function badgeToneColors(colors: ThemeColors, tone: BadgeTone) {
  switch (tone) {
    case 'accent':
      return { base: colors.accent, on: colors.accentForeground };
    case 'info':
      return { base: colors.info, on: colors.controlThumb };
    case 'success':
      return { base: colors.success, on: colors.controlThumb };
    case 'warning':
      return { base: colors.warning, on: colors.controlThumb };
    case 'danger':
      return { base: colors.danger, on: colors.controlThumb };
    default:
      return { base: colors.textSecondary, on: colors.background };
  }
}
const toneColors = badgeToneColors;

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  variant?: BadgeVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  animated?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const BADGE = {
  sm: { h: 20, pad: 6, radius: 6, glyph: 12, gap: 4, text: { ...typeScale.caption, fontFamily: fonts.bodyMedium } },
  lg: { h: 32, pad: 12, radius: 12, glyph: 16, gap: 4, text: typeScale.bodyMedium },
  md: { h: 24, pad: 8, radius: 8, glyph: 14, gap: 4, text: typeScale.label },
} as const;

export function Badge({ label, tone = 'neutral', variant = 'soft', size = 'md', icon, animated = true, accessibilityLabel, style }: BadgeProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const move = animated && !reduced;
  const dims = BADGE[size];
  const dark = scheme === 'dark';
  const { base, on } = toneColors(colors, tone);
  const bg =
    variant === 'solid'
      ? base
      : variant === 'outline'
        ? alpha(base, 0)
        : tone === 'neutral'
          ? colors.surfaceMuted
          : tone === 'accent'
            ? colors.accentSoft
            : alpha(base, dark ? 0.18 : 0.1);
  const border = variant === 'outline' || (tone === 'neutral' && variant === 'soft') ? colors.border : alpha(base, 0);
  const fg = variant === 'solid' ? on : tone === 'accent' ? colors.accent : colors.foreground;
  const glyphColor = variant === 'solid' ? on : tone === 'neutral' ? colors.textSecondary : base;

  const width = useSharedValue(-1);
  const onMeasure = (w: number) => {
    const target = Math.ceil(w) + dims.pad * 2 + 2;
    width.value = width.value < 0 || !move ? target : withSpring(target, motion.morph);
  };
  const box = useAnimatedStyle(
    () => ({
      ...(width.value < 0 ? { opacity: 0 } : { width: width.value, opacity: 1 }),
      backgroundColor: move ? withTiming(bg, motion.blend) : bg,
      borderColor: move ? withTiming(border, motion.blend) : border,
    }),
  );

  const glyph = icon ? <Icon icon={icon} size={dims.glyph} color={glyphColor} /> : null;
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: dims.gap }}>
      {glyph}
      <RNText numberOfLines={1} style={[dims.text, { color: fg }]}>
        {label}
      </RNText>
    </View>
  );

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[{ height: dims.h, borderRadius: dims.radius, borderWidth: 1, justifyContent: 'center', overflow: 'hidden' }, style, box]}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: 600, flexDirection: 'row', opacity: 0 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View key={`${label}|${glyph ? 1 : 0}`} onLayout={e => onMeasure(e.nativeEvent.layout.width)}>
          {content}
        </View>
      </View>
      <Fade id={`${label}|${tone}|${variant}`} animated={move}>
        {content}
      </Fade>
    </Animated.View>
  );
}

function Fade({ id, children, animated }: { id: string; children: ReactNode; animated: boolean }) {
  const last = useRef({ id, node: children });
  const [leaving, setLeaving] = useState<{ id: string; node: ReactNode }[]>([]);
  if (last.current.id !== id) {
    const prev = last.current;
    last.current = { id, node: children };
    if (animated) setLeaving(l => [...l.filter(x => x.id !== id && x.id !== prev.id), prev]);
  } else last.current.node = children;
  const first = useRef(true);
  useEffect(() => {
    first.current = false;
  }, []);
  const drop = useCallback((gone: string) => setLeaving(l => l.filter(x => x.id !== gone)), []);
  return [
    ...leaving.map(l => (
      <FadeLayer key={l.id} id={l.id} current={false} initial={false} onGone={drop}>
        {l.node}
      </FadeLayer>
    )),
    <FadeLayer key={id} id={id} current initial={first.current || !animated} onGone={drop}>
      {children}
    </FadeLayer>,
  ];
}

function FadeLayer({ id, current, initial, onGone, children }: { id: string; current: boolean; initial: boolean; onGone: (id: string) => void; children: ReactNode }) {
  const o = useSharedValue(initial ? 1 : 0);
  useEffect(() => {
    if (current) o.value = initial ? 1 : withDelay(70, withTiming(1, motion.crossfade));
    else o.value = withTiming(0, { duration: 120, easing: motion.easeOut }, f => f && scheduleOnRN(onGone, id));
  }, [current, initial, o, id, onGone]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: -200, right: -200, alignItems: 'center', justifyContent: 'center' }, style]}>
      {children}
    </Animated.View>
  );
}
