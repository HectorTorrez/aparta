import { controlHeight } from './theme';
import { type ControlIcon } from './tokens';
import { RollingNumber } from './rolling-number';
import { Avatar } from './avatar';
import { Icon as ArcIcon } from './ui';
import { useEffect, type ReactNode } from 'react';
import { Pressable, View, type AccessibilityActionEvent, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { maxFontScale, motion, type as typeScale, useTheme, type ThemeColors } from './theme';
import { selectionFeedback } from '../../services/feedback';

export type ChipVariant = 'filled' | 'soft' | 'outline';
export type ChipTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
export type ChipSize = 'sm' | 'md' | 'lg';

export interface ChipProps {
  label: string;
  variant?: ChipVariant;
  tone?: ChipTone;
  size?: ChipSize;
  trailingIcon?: ControlIcon;
  icon?: ControlIcon;
  avatar?: ImageSourcePropType;
  count?: number;
  selected?: boolean;
  onPress?: () => void;
  onClose?: () => void;
  closeLabel?: string;
  disabled?: boolean;
  animated?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const BORDER = 1;

const SIZES = {
  lg: { h: controlHeight.lg, pad: 20, media: 40, close: 32, glyph: 20, closeGlyph: 14, text: typeScale.bodyMedium },
  md: { h: controlHeight.md, pad: 16, media: 32, close: 28, glyph: 18, closeGlyph: 12, text: { ...typeScale.callout, fontFamily: typeScale.bodyMedium.fontFamily } },
  sm: { h: controlHeight.sm, pad: 12, media: 26, close: 24, glyph: 16, closeGlyph: 11, text: typeScale.label },
} as const;

function alpha(hex: string, a: number) {
  if (!hex.startsWith('#')) return hex;
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

interface Swatch {
  bg: string;
  border: string;
  fg: string;
  press: string;
}

const DEEPER: Partial<Record<ChipTone, number>> = { success: 0.58, warning: 0.62, danger: 0.82 };

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const part = (shift: number) => Math.round(((n >> shift) & 255) * k);
  return `rgb(${part(16)},${part(8)},${part(0)})`;
}

function swatch(colors: ThemeColors, dark: boolean, variant: ChipVariant, tone: ChipTone): Swatch {
  const base = tone === 'neutral' ? colors.foreground : tone === 'accent' ? colors.accent : colors[tone];
  const ink = tone === 'neutral' ? colors.foreground : dark ? base : shade(base, DEEPER[tone] ?? 1);
  if (variant === 'filled') {
    const fg = tone === 'neutral' ? colors.background : tone === 'accent' ? colors.accentForeground : '#ffffff';
    return { bg: base, border: base, fg, press: dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.14)' };
  }
  if (variant === 'soft') {
    const bg =
      tone === 'neutral'
        ? alpha(colors.foreground, dark ? 0.09 : 0.055)
        : tone === 'accent'
          ? colors.accentSoft
          : alpha(base, dark ? 0.18 : 0.12);
    return {
      bg,
      border: alpha(base, 0),
      fg: ink,
      press: alpha(colors.foreground, dark ? 0.08 : 0.05),
    };
  }
  return {
    bg: colors.surface,
    border: tone === 'neutral' ? colors.border : alpha(base, dark ? 0.5 : 0.36),
    fg: ink,
    press: alpha(colors.foreground, dark ? 0.08 : 0.04),
  };
}

export function Chip({
  label,
  variant = 'soft',
  tone = 'neutral',
  size = 'md',
  icon: Icon,
  trailingIcon,
  avatar,
  count,
  selected,
  onPress,
  onClose,
  closeLabel,
  disabled,
  animated = true,
  accessibilityLabel,
  style,
}: ChipProps) {
  const { colors, scheme } = useTheme();
  const dark = scheme === 'dark';
  const reduced = useReducedMotion() || !animated;
  const dims = SIZES[size];
  const selectable = selected !== undefined;
  const isOn = !!selected;

  const rest = swatch(colors, dark, variant, tone);
  const on: Swatch =
    variant === 'filled'
      ? rest
      : {
          bg: colors.accentSoft,
          border: variant === 'outline' ? alpha(colors.accent, dark ? 0.6 : 0.5) : alpha(colors.accent, 0),
          fg: colors.accent,
          press: alpha(colors.accent, 0.08),
        };

  const sel = useSharedValue(isOn ? 1 : 0);
  const press = useSharedValue(0);
  useEffect(() => {
    sel.value = reduced ? (isOn ? 1 : 0) : withTiming(isOn ? 1 : 0, { ...motion.blend, duration: 160 });
  }, [isOn, reduced, sel]);

  const shell = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(sel.value, [0, 1], [rest.bg, on.bg]),
    borderColor: interpolateColor(sel.value, [0, 1], [rest.border, on.border]),
  }));
  const pressFill = useAnimatedStyle(() => ({ opacity: press.value }));
  const textColor = useAnimatedStyle(() => ({ color: interpolateColor(sel.value, [0, 1], [rest.fg, on.fg]) }));

  const media = avatar ? 'avatar' : Icon ? 'icon' : null;
  const inset = (dims.h - dims.media) / 2 - BORDER;
  const padLeft = media === 'avatar' ? inset : dims.pad - (media ? 2 : 0);
  const padRight = onClose ? (dims.h - dims.close) / 2 - BORDER : dims.pad - (trailingIcon ? 2 : 0);

  const role = selectable ? 'checkbox' : onPress ? 'button' : 'text';
  const a11yLabel = accessibilityLabel ?? (count !== undefined ? `${label}, ${count}` : label);

  const body = (
    <Animated.View
      style={[
        {
          height: dims.h,
          borderRadius: dims.h / 2,
          borderCurve: 'continuous',
          borderWidth: BORDER,
          paddingLeft: padLeft,
          paddingRight: padRight,
          flexDirection: 'row',
          alignItems: 'center',
          overflow: 'hidden',
        },
        shell,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: isOn ? on.press : rest.press }, pressFill]}
      />

      {media === 'avatar' ? (
        <View style={{ marginRight: 8 }}>
          <Avatar source={avatar} size={dims.media} />
        </View>
      ) : Icon ? (
        <View style={{ width: dims.glyph, height: dims.glyph, marginRight: 6 }}>
          <DualGlyph
            sel={sel}
            size={dims.glyph}
            a={<ArcIcon icon={Icon} size={dims.glyph} color={rest.fg} />}
            b={<ArcIcon icon={Icon} size={dims.glyph} color={on.fg} />}
          />
        </View>
      ) : null}

      <Animated.Text numberOfLines={1} maxFontSizeMultiplier={maxFontScale.label} style={[dims.text, { flexShrink: 1 }, textColor]}>
        {label}
      </Animated.Text>
      {trailingIcon ? (
        <View style={{ marginLeft: 8 }}>
          <ArcIcon icon={trailingIcon} size={dims.glyph} color={isOn ? on.fg : rest.fg} />
        </View>
      ) : null}

      {count !== undefined ? (
        <RollingNumber
          value={count}
          reserve={count < 99 ? [99] : undefined}
          animated={!reduced}
          variant="label"
          color={isOn ? on.fg : rest.fg}
          style={{ marginLeft: 6, opacity: 0.72 }}
          textStyle={{ textAlign: 'right' }}
        />
      ) : null}

      {onClose ? (
        <CloseButton
          size={dims.close}
          glyph={dims.closeGlyph}
          sel={sel}
          restColor={rest.fg}
          onColor={on.fg}
          label={closeLabel ?? `Quitar ${label}`}
          disabled={disabled}
          reduced={reduced}
          onPress={() => {
            onClose();
          }}
        />
      ) : null}
    </Animated.View>
  );

  const vSlop = Math.max(0, (44 - dims.h) / 2);
  const shared = {
    accessible: true,
    accessibilityRole: role,
    accessibilityLabel: a11yLabel,
    accessibilityState: { checked: selectable ? isOn : undefined, disabled: !!disabled },
    accessibilityActions: onClose && !disabled ? [{ name: 'delete', label: closeLabel ?? `Quitar ${label}` }] : undefined,
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === 'delete') onClose?.();
    },
    style: [{ opacity: disabled ? 0.4 : 1 }, style],
  } as const;

  if (!onPress) return <View {...shared}>{body}</View>;
  return (
    <Pressable
      {...shared}
      disabled={disabled}
      onPress={() => {
        if (selectable) selectionFeedback();
        onPress();
      }}
      onPressIn={() => {
        press.value = 1;
      }}
      onPressOut={() => {
        press.value = reduced ? 0 : withTiming(0, motion.fade);
      }}
      hitSlop={{ top: vSlop, bottom: vSlop }}
    >
      {body}
    </Pressable>
  );
}

function DualGlyph({ sel, size, a, b }: { sel: SharedValue<number>; size: number; a: ReactNode; b: ReactNode }) {
  const aStyle = useAnimatedStyle(() => ({ opacity: 1 - sel.value }));
  const bStyle = useAnimatedStyle(() => ({ opacity: sel.value }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[{ position: 'absolute' }, aStyle]}>{a}</Animated.View>
      <Animated.View style={[{ position: 'absolute' }, bStyle]}>{b}</Animated.View>
    </View>
  );
}

function CloseButton({
  size,
  glyph,
  sel,
  restColor,
  onColor,
  label,
  disabled,
  reduced,
  onPress,
}: {
  size: number;
  glyph: number;
  sel: SharedValue<number>;
  restColor: string;
  onColor: string;
  label: string;
  disabled?: boolean;
  reduced: boolean;
  onPress: () => void;
}) {
  const p = useSharedValue(0);
  const fill = useAnimatedStyle(() => ({ opacity: p.value }));
  const restStyle = useAnimatedStyle(() => ({ opacity: 1 - sel.value }));
  const onStyle = useAnimatedStyle(() => ({ opacity: sel.value }));
  const slop = (44 - size) / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={{ top: slop, bottom: slop, right: slop, left: 4 }}
      onPress={onPress}
      onPressIn={() => {
        p.value = reduced ? 1 : withTiming(1, motion.fade);
      }}
      onPressOut={() => {
        p.value = reduced ? 0 : withTiming(0, motion.fade);
      }}
      style={{ width: size, height: size, marginLeft: 4, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: alpha(restColor.startsWith('#') ? restColor : '#000000', 0.12),
          },
          fill,
        ]}
      />
      <Animated.View style={[{ position: 'absolute', opacity: 0.64 }, restStyle]}>
        <ArcIcon icon="close" size={glyph} color={restColor} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute' }, onStyle]}>
        <ArcIcon icon="close" size={glyph} color={onColor} />
      </Animated.View>
    </Pressable>
  );
}
