import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text as RNText, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from './theme';
import { maxFontScale, type as typeScale, type TypeVariant } from './theme';

export interface RollingNumberProps {
  value: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  direction?: 'auto' | 'up' | 'down';
  variant?: TypeVariant;
  color?: string;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  animated?: boolean;
  reserve?: number[];
}

export const SWAP_MS = 160;
const HANDOVER = 0.4;
const THIN = 0.3;

export function leaving(p: number) {
  'worklet';
  return p < HANDOVER ? 1 - (1 - THIN) * (p / HANDOVER) : 0;
}

export function arriving(p: number) {
  'worklet';
  if (p < HANDOVER) return 0;
  const left = 1 - (p - HANDOVER) / (1 - HANDOVER);
  return 1 - (1 - THIN) * left * left;
}

export const LIVE_MS = 120;

type Anchor = 'left' | 'right' | 'center';
type Leaving = { text: string; color: string; up: boolean };
type Shown = { id: number; text: string; rank?: number; color: string; at: number; leaving: Leaving | null };

const isDigit = (c: string) => c >= '0' && c <= '9';

export function stays(text: string, other: string, anchor: Anchor): boolean[] {
  const a = Array.from(text);
  const b = Array.from(other);
  const out = a.map(() => false);
  if (anchor === 'center' && a.length !== b.length) return out;
  for (let k = 0; k < Math.min(a.length, b.length); k++) {
    const i = anchor === 'right' ? a.length - 1 - k : k;
    const j = anchor === 'right' ? b.length - 1 - k : k;
    if (a[i] === b[j]) out[i] = true;
    else if (!isDigit(a[i]) || !isDigit(b[j])) return anchor === 'center' ? out.fill(false) : out;
  }
  return out;
}

export function Masked({ text, hidden, font, scale }: { text: string; hidden: boolean[] | null; font: StyleProp<TextStyle>; scale?: number }) {
  const runs: { text: string; hide: boolean }[] = [];
  Array.from(text).forEach((char, i) => {
    const hide = !!hidden?.[i];
    const last = runs[runs.length - 1];
    if (last && last.hide === hide) last.text += char;
    else runs.push({ text: char, hide });
  });
  return (
    <RNText style={font} numberOfLines={1} maxFontSizeMultiplier={scale} importantForAccessibility="no">
      {runs.length < 2 && !runs[0]?.hide ? text : runs.map((run, i) => (run.hide ? <RNText key={i} style={styles.hidden}>{run.text}</RNText> : run.text))}
    </RNText>
  );
}

export function RollingNumber({ value, format, locale = 'es-SV', direction = 'auto', reserve, accessibilityLabel, ...rest }: RollingNumberProps) {
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [locale, format && JSON.stringify(format)]);
  const text = formatter.format(value);
  return (
    <RollingText
      {...rest}
      text={text}
      rank={direction === 'auto' ? value : undefined}
      direction={direction === 'down' ? 'down' : 'up'}
      reserve={reserve?.map((v) => formatter.format(v))}
      accessibilityLabel={accessibilityLabel ? `${accessibilityLabel}, ${text}` : text}
    />
  );
}

export interface RollingTextProps {
  text: string;
  rank?: number;
  direction?: 'up' | 'down' | 'none';
  reserve?: string[];
  variant?: TypeVariant;
  color?: string;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  animated?: boolean;
  accessibilityLabel?: string;
}

export function RollingText({
  text,
  rank,
  direction = 'up',
  reserve,
  variant = 'display',
  color,
  textStyle,
  style,
  animated = true,
  accessibilityLabel = text,
}: RollingTextProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion() || !animated;

  const flat = StyleSheet.flatten([typeScale[variant], { color: color ?? colors.foreground }, textStyle]) as TextStyle;
  const lineHeight = flat.lineHeight ?? Math.round((flat.fontSize ?? 15) * 1.2);
  const font: TextStyle = { ...flat, lineHeight, fontVariant: ['tabular-nums'] };
  const ink = flat.color as string;
  const anchor: Anchor = flat.textAlign === 'right' || flat.textAlign === 'center' ? flat.textAlign : 'left';

  const [shown, setShown] = useState<Shown>({ id: 0, text, rank, color: ink, at: 0, leaving: null });
  if (shown.text !== text) {
    const at = Date.now();
    const up = rank !== undefined && shown.rank !== undefined ? rank >= shown.rank : direction !== 'down';
    setShown({
      id: shown.id + 1,
      text,
      rank,
      color: ink,
      at,
      leaving: reduced || at - shown.at < LIVE_MS ? null : { text: shown.text, color: shown.color, up },
    });
  } else if (shown.color !== ink) {
    setShown({ ...shown, color: ink });
  }
  const settle = useCallback((id: number) => setShown((s) => (s.id === id ? { ...s, leaving: null } : s)), []);

  const old = shown.text === text ? shown.leaving : null;
  const recolored = !!old && old.color !== ink;
  const kept = old ? stays(text, old.text, anchor).map((same) => same && !recolored) : null;
  const reserved = [...new Set(reserve ?? [])].filter((r) => r !== text);

  return (
    <View style={[styles.row, style]} accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel}>
      <View style={styles.slot}>
        <Masked text={text} hidden={kept && kept.map((same) => !same)} font={font} scale={maxFontScale[variant]} />
        {reserved.map((r) => (
          <RNText key={r} aria-hidden importantForAccessibility="no" numberOfLines={1} maxFontSizeMultiplier={maxFontScale[variant]} style={[font, styles.sizer]}>
            {r}
          </RNText>
        ))}
        {old && kept ? (
          <DigitSwap
            key={shown.id}
            id={shown.id}
            text={text}
            kept={kept}
            old={old}
            oldKept={stays(old.text, text, anchor).map((same) => same && !recolored)}
            anchor={anchor}
            font={font}
            scale={maxFontScale[variant]}
            nudge={direction === 'none' ? 0 : Math.min(5, lineHeight * 0.16)}
            onDone={settle}
          />
        ) : null}
      </View>
    </View>
  );
}

function DigitSwap({ id, text, kept, old, oldKept, anchor, font, scale, nudge, onDone }: {
  id: number;
  text: string;
  kept: boolean[];
  old: Leaving;
  oldKept: boolean[];
  anchor: Anchor;
  font: TextStyle;
  scale: number;
  nudge: number;
  onDone: (id: number) => void;
}) {
  const p = useSharedValue(0);
  const by = old.up ? nudge : -nudge;
  useEffect(() => {
    p.value = withTiming(1, { duration: SWAP_MS, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(onDone, id);
    });
  }, [p, id, onDone]);
  const exit = useAnimatedStyle(() => ({ opacity: leaving(p.value), transform: [{ translateY: -by * Math.min(1, p.value / HANDOVER) }] }));
  const enter = useAnimatedStyle(() => {
    const left = 1 - Math.max(0, p.value - HANDOVER) / (1 - HANDOVER);
    return { opacity: arriving(p.value), transform: [{ translateY: by * left * left }] };
  });
  const spare = Math.max(0, old.text.length - text.length) * (font.fontSize ?? 15);
  const room = anchor === 'left' ? { left: 0, right: -spare } : anchor === 'right' ? { left: -spare, right: 0 } : { left: -spare, right: -spare };
  return (
    <>
      <Animated.View pointerEvents="none" aria-hidden style={[styles.layer, room, exit]}>
        <Masked text={old.text} hidden={oldKept} font={{ ...font, color: old.color }} scale={scale} />
      </Animated.View>
      <Animated.View pointerEvents="none" aria-hidden style={[styles.layer, styles.fill, enter]}>
        <Masked text={text} hidden={kept} font={font} scale={scale} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  slot: { flexShrink: 1 },
  hidden: { color: 'transparent' },
  sizer: { height: 0, opacity: 0 },
  layer: { position: 'absolute', top: 0 },
  fill: { left: 0, right: 0 },
});
