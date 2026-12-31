import { controlHeight } from './theme';
import { type ControlSize, type ControlIcon } from './tokens';
import { Avatar } from './avatar';
import { ToggleSwitch } from './toggle-switch';
import { isValidElement, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Spinner } from './spinner';
import { motion, useTheme } from './theme';
import { Icon, Text } from './ui';
import { selectionFeedback } from '../../services/feedback';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const PAD = 16;
const GAP = 12;
const TICK = 'M4 10.5 L8 14.5 L16 5.5';
const TICK_LEN = 20;

export type ListRowLeading =
  | { icon: ControlIcon; color?: string }
  | { person: { name: string; avatar?: ImageSourcePropType }; size?: 32 | 40 }
  | ReactElement;

export type ListRowAccessory = 'chevron' | 'switch' | 'check' | 'none';

export interface ListRowProps {
  size?: ControlSize;
  icon?: ControlIcon;
  trailingIcon?: ControlIcon;
  tone?: 'neutral' | 'danger';
  title: string;
  subtitle?: string;
  leading?: ListRowLeading;
  value?: string;
  accessory?: ListRowAccessory;
  trailing?: ReactNode;
  switchValue?: boolean;
  defaultSwitchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  selected?: boolean;
  onPress?: () => void;
  loading?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  separator?: boolean;
  animation?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

function isNode(l: ListRowLeading): l is ReactElement {
  return isValidElement(l);
}

function leadingWidth(l?: ListRowLeading) {
  if (!l) return 0;
  if (isNode(l)) return 32;
  if ('person' in l) return l.size ?? 32;
  return 24;
}

function Leading({ leading, destructive }: { leading: ListRowLeading; destructive?: boolean }) {
  const { colors } = useTheme();
  if (isNode(leading)) return <View style={{ width: 32, alignItems: 'center', justifyContent: 'center' }}>{leading}</View>;
  if ('person' in leading) return <Avatar person={leading.person} size={leading.size ?? 32} />;
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      <Icon icon={leading.icon} size={20} color={leading.color ?? (destructive ? colors.danger : colors.textSecondary)} />
    </View>
  );
}

function Value({ text, still }: { text: string; still: boolean }) {
  const [shown, setShown] = useState<{ text: string; last?: string }>({ text });
  if (shown.text !== text) setShown({ text, last: still ? undefined : shown.text });
  return (
    <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
      {shown.last === undefined ? null : <ValueText key={`${text}<${shown.last}`} text={shown.last} from={1} to={0} />}
      <ValueText key={text} text={text} from={shown.last === undefined ? 1 : 0} to={1} />
    </View>
  );
}

function ValueText({ text, from, to }: { text: string; from: number; to: number }) {
  const opacity = useSharedValue(from);
  useEffect(() => {
    if (from !== to) opacity.value = withTiming(to, to ? motion.crossfade : motion.exit);
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[to ? { flexShrink: 1 } : { position: 'absolute', right: 0, top: 0, width: 200 }, style]}
      importantForAccessibility={to ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!to}
    >
      <Text tone="muted" numberOfLines={1} tabular align="right">
        {text}
      </Text>
    </Animated.View>
  );
}

function Tick({ on, still }: { on: boolean; still: boolean }) {
  const { colors } = useTheme();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = still ? (on ? 1 : 0) : on ? withTiming(1, { duration: 220, easing: motion.easeOut }) : withTiming(0, motion.exit);
  }, [on, still, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: TICK_LEN * (1 - p.value), opacity: Math.min(1, p.value * 3) }));
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <AnimatedPath
        d={TICK}
        stroke={colors.accent}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={TICK_LEN}
        animatedProps={props}
      />
    </Svg>
  );
}

export function ListRow({
  title,
  subtitle,
  size = 'md',
  icon,
  trailingIcon,
  tone,
  leading = icon ? { icon } : undefined,
  value,
  accessory,
  trailing = trailingIcon ? <Icon icon={trailingIcon} size={18} /> : undefined,
  switchValue,
  defaultSwitchValue = false,
  onSwitchChange,
  selected = false,
  onPress,
  loading,
  destructive = tone === 'danger',
  disabled,
  separator,
  animation = true,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ListRowProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const still = reduced || !animation;
  const kind: ListRowAccessory = accessory ?? (onPress && !trailingIcon ? 'chevron' : 'none');
  const [ownSwitch, setOwnSwitch] = useState(defaultSwitchValue);
  const on = switchValue ?? ownSwitch;
  const pressed = useSharedValue(0);

  const setSwitch = (next: boolean) => {
    if (switchValue === undefined) setOwnSwitch(next);
    onSwitchChange?.(next);
  };

  const handlePress = () => {
    if (kind === 'switch') {
      selectionFeedback();
      setSwitch(!on);
    } else if (kind === 'check') selectionFeedback();
    onPress?.();
  };

  const fill = useAnimatedStyle(() => ({ opacity: pressed.value }));
  const pressFill = scheme === 'dark' ? colors.surfaceMuted : colors.borderSubtle;

  const tall = !!subtitle;
  const insetLeft = PAD + (leading ? leadingWidth(leading) + GAP : 0);
  const role = kind === 'switch' ? 'switch' : onPress ? 'button' : undefined;
  const spoken = accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(', ');

  const shared = {
    accessible: !trailing || !!onPress,
    accessibilityRole: role,
    accessibilityLabel: spoken,
    accessibilityHint,
    accessibilityState: {
      disabled: !!disabled || !!loading,
      busy: !!loading,
      checked: kind === 'switch' ? on : undefined,
      selected: kind === 'check' ? selected : undefined,
    },
    style: [{ overflow: 'hidden', justifyContent: 'center', opacity: disabled ? 0.4 : 1 }, style],
  } as const;
  const content = (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: pressFill }, fill]} />
      <View
        style={{
          minHeight: tall ? controlHeight[size] + 20 : controlHeight[size],
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: PAD,
          paddingVertical: 8,
          gap: GAP,
        }}
      >
        {leading ? <Leading leading={leading} destructive={destructive} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} tone={destructive ? 'danger' : 'primary'}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" tone="secondary" numberOfLines={1} style={{ marginTop: 1 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {value !== undefined || trailing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, maxWidth: '62%' }}>
            {value !== undefined ? <Value text={value} still={still} /> : null}
            {trailing}
          </View>
        ) : null}

        {loading ? (
          <Animated.View entering={still ? undefined : FadeIn.duration(150)} style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
            <Spinner size={16} animated={!still} />
          </Animated.View>
        ) : kind === 'chevron' ? (
          <View style={{ marginRight: -4, marginLeft: -4 }}>
            <Icon icon="chevron-forward" size={16} color={colors.borderStrong} />
          </View>
        ) : kind === 'check' ? (
          <Tick on={selected} still={still} />
        ) : kind === 'switch' ? (
          <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ToggleSwitch value={on} size={size === 'sm' ? 'sm' : 'md'} animated={!still} accessibilityLabel={title} />
          </View>
        ) : null}
      </View>
      {separator ? (
        <View
          style={{
            position: 'absolute',
            left: insetLeft,
            right: PAD,
            bottom: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: colors.border,
          }}
        />
      ) : null}
    </>
  );

  if (!onPress && kind !== 'switch') return <View {...shared}>{content}</View>;
  return (
    <Pressable
      {...shared}
      disabled={!!disabled || !!loading}
      onPress={handlePress}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = still ? 0 : withTiming(0, motion.fade);
      }}
    >
      {content}
    </Pressable>
  );
}
