import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, tweenAt } from "@/lib/motion";

export function useTweenedNumber(target: number, durationMs = 700) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const duration = prefersReducedMotion() ? 0 : durationMs;
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = duration ? (now - startedAt) / duration : 1;
      current.current = tweenAt(from, target, progress);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);
  return shown;
}
