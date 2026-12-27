const easeOut = (progress: number) => 1 - (1 - progress) ** 4;

export function tweenAt(from: number, to: number, progress: number) {
  if (progress >= 1) return to;
  const value = from + (to - from) * easeOut(Math.max(0, progress));
  return Math.round(value * 100) / 100;
}

export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
