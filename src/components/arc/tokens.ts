import type { IconName } from './ui';
import { controlHeight, radius, type as typography } from './theme';

export const overlay = { light: 'rgba(0,0,0,0.18)', dark: 'rgba(0,0,0,0.45)' } as const;

export type ControlSize = keyof typeof controlHeight;
export type ControlIcon = IconName;

export const actionSize = {
  sm: { height: controlHeight.sm, pad: 16, radius: radius.sm, glyph: 16, gap: 8, text: typography.label },
  md: { height: controlHeight.md, pad: 20, radius: radius.control, glyph: 18, gap: 8, text: typography.bodyMedium },
  lg: { height: controlHeight.lg, pad: 24, radius: radius.control, glyph: 20, gap: 8, text: typography.bodyMedium },
} as const;

export const hitSlopFor = (height: number) => Math.max(0, (controlHeight.md - height) / 2);

export const pressRow = { borderRadius: radius.sm, borderCurve: 'continuous', overflow: 'hidden' } as const;

export const rowMessageHeight = typography.body.lineHeight + 2 + typography.caption.lineHeight;
