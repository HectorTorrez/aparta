import { useEffect, useState } from 'react';
import { StyleSheet, Text as RNText, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion, useTheme } from './theme';
import { fonts } from './theme';
import { Icon } from './ui';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';
export type AvatarColor = 'default' | 'accent';

export interface AvatarProps {
  person?: { name: string; avatar?: ImageSourcePropType };
  source?: ImageSourcePropType;
  name?: string;
  size?: AvatarSize | number;
  shape?: 'circle' | 'rounded';
  color?: AvatarColor;
  tone?: AvatarColor;
  variant?: 'circle' | 'rounded';
  status?: AvatarStatus;
  ring?: boolean | string;
  cutout?: string;
  animation?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const SIZES: Record<AvatarSize, number> = { xs: 24, sm: 32, md: 40, lg: 56, xl: 80 };

const LATE_MS = 400;

export function initials(name?: string) {
  if (!name) return '';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = words[0][0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

export function Avatar({
  person,
  source,
  name,
  size = 'md',
  variant,
  tone,
  shape = variant ?? 'circle',
  color = tone ?? 'default',
  status,
  ring,
  cutout,
  animation = true,
  accessibilityLabel,
  style,
}: AvatarProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion() || !animation;
  const px = typeof size === 'number' ? size : SIZES[size];
  const src = source ?? person?.avatar;
  const label = name ?? person?.name;
  const [failed, setFailed] = useState(false);
  const [late, setLate] = useState(false);
  const shown = useSharedValue(0);

  const sourceKey = JSON.stringify(src ?? null);
  useEffect(() => {
    setFailed(false);
    setLate(false);
    shown.value = 0;
    const timer = setTimeout(() => setLate(true), LATE_MS);
    return () => clearTimeout(timer);
  }, [sourceKey, shown]);

  const photo = useAnimatedStyle(() => ({ opacity: shown.value }));
  const r = shape === 'circle' ? px / 2 : Math.round(px * 0.28);
  const text = initials(label);
  const photoed = !!src && !failed;
  const fill = color === 'accent' ? colors.accentSoft : colors.border;
  const ink = color === 'accent' ? colors.accent : colors.textSecondary;
  const surface = cutout ?? colors.surface;

  const ringColor = ring === true ? colors.accent : typeof ring === 'string' ? ring : null;
  const ringGap = px >= 56 ? 3 : 2;
  const ringW = px >= 56 ? 2.5 : 2;

  const badge = Math.max(8, Math.round(px * 0.26));
  const badgeEdge = px >= 56 ? 3 : 2;
  const statusColor = status
    ? { online: colors.success, away: colors.warning, busy: colors.danger, offline: colors.borderStrong }[status]
    : null;

  const badgeAt = (ringColor ? ringGap + ringW : 0) + px * (shape === 'circle' ? 0.146 : 0.06) - (badge + badgeEdge * 2) / 2;

  const spoken = accessibilityLabel ?? [label ?? 'Avatar', status].filter(Boolean).join(', ');

  const face = (
    <View
      style={{
        width: px,
        height: px,
        borderRadius: r,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {photoed && !late ? null : text ? (
        <RNText
          allowFontScaling={false}
          style={{ fontFamily: fonts.bodyMedium, fontSize: Math.min(28, Math.round(px * 0.36)), letterSpacing: -0.2, color: ink }}
        >
          {px < 28 ? text.slice(0, 1) : text}
        </RNText>
      ) : (
        <Icon icon="person-outline" size={Math.round(px * 0.5)} color={ink} />
      )}
      {photoed ? (
        <Animated.Image
          source={src}
          accessibilityIgnoresInvertColors
          onLoad={() => {
            shown.value = reduced ? 1 : withTiming(1, motion.crossfade);
          }}
          onError={() => setFailed(true)}
          style={[StyleSheet.absoluteFill, { width: px, height: px }, photo]}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: r, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.foreground + '14' }]}
      />
    </View>
  );

  const outer = ringColor ? px + (ringGap + ringW) * 2 : px;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={spoken} style={[{ width: outer, height: outer }, style]}>
      {ringColor ? (
        <View
          style={{
            width: outer,
            height: outer,
            borderRadius: shape === 'circle' ? outer / 2 : r + ringGap + ringW,
            borderCurve: 'continuous',
            borderWidth: ringW,
            borderColor: ringColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {face}
        </View>
      ) : (
        face
      )}
      {statusColor ? (
        <View
          style={{
            position: 'absolute',
            right: badgeAt,
            bottom: badgeAt,
            width: badge + badgeEdge * 2,
            height: badge + badgeEdge * 2,
            borderRadius: badge,
            backgroundColor: surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Presence status={status!} size={badge} color={statusColor} cutout={surface} />
        </View>
      ) : null}
    </View>
  );
}

function Presence({ status, size, color, cutout }: { status: AvatarStatus; size: number; color: string; cutout: string }) {
  if (status === 'offline')
    return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(1.5, size * 0.2), borderColor: color }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {status === 'away' ? (
        <View
          style={{
            position: 'absolute',
            top: -size * 0.14,
            left: -size * 0.2,
            width: size * 0.76,
            height: size * 0.76,
            borderRadius: size * 0.38,
            backgroundColor: cutout,
          }}
        />
      ) : status === 'busy' ? (
        <View style={{ width: size * 0.54, height: Math.max(1.5, size * 0.16), borderRadius: size, backgroundColor: '#ffffff' }} />
      ) : null}
    </View>
  );
}
