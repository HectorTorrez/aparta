import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

export type RevealState = "idle" | "waiting" | "playing";

export function useReveal<T extends HTMLElement>(visibleShare = 0.4) {
  const ref = useRef<T>(null);
  const [state, setState] = useState<RevealState>("idle");
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    setState("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("playing");
        observer.disconnect();
      },
      { threshold: visibleShare },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [visibleShare]);
  return { ref, state };
}
