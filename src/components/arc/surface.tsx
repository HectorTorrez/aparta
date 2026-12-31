import { radius as radii } from './theme';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme, type ThemeColors } from './theme';

export type SurfaceVariant = 'default' | 'secondary' | 'tertiary' | 'transparent';

export interface SurfaceProps extends ViewProps {
  variant?: SurfaceVariant;
  padding?: number;
  radius?: number;
  elevated?: boolean;
}

export function surfaceFill(colors: ThemeColors, dark: boolean, variant: SurfaceVariant) {
  if (variant === 'default') return colors.surface;
  if (variant === 'transparent') return 'transparent';
  if (variant === 'secondary') return dark ? '#252525' : '#f3f3f3';
  return dark ? '#323232' : '#e8e8e8';
}

export function Surface({ variant = 'default', padding = 16, radius = radii.panel, elevated = false, style, children, ...rest }: SurfaceProps) {
  const { colors, scheme } = useTheme();
  const dark = scheme === 'dark';
  const lift = elevated && variant === 'default';
  return (
    <View
      {...rest}
      style={[
        {
          padding,
          borderRadius: radius,
          borderCurve: 'continuous',
          backgroundColor: lift ? colors.surfaceRaised : surfaceFill(colors, dark, variant),
        },
        variant === 'default' && {
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: dark ? colors.border : colors.borderSubtle,
        },
        lift && !dark && {
          boxShadow: '0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06)',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
