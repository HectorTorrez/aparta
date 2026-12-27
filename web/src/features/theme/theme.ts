import {
  parseThemePreference,
  resolveColorScheme,
  type ThemePreference,
} from "@domain/theme";
import { useSyncExternalStore } from "react";

const THEME_KEY = "aparta-theme";

export const themeScript = `(()=>{let p;try{p=localStorage.getItem("${THEME_KEY}")}catch{}const d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)})()`;

const listeners = new Set<() => void>();

const systemQuery = () => matchMedia("(prefers-color-scheme: dark)");

export const readTheme = () =>
  parseThemePreference(localStorage.getItem(THEME_KEY));

export function applyTheme(preference: ThemePreference) {
  const scheme = resolveColorScheme(
    preference,
    systemQuery().matches ? "dark" : "light",
  );
  document.documentElement.classList.toggle("dark", scheme === "dark");
}

export function saveTheme(preference: ThemePreference) {
  localStorage.setItem(THEME_KEY, preference);
  applyTheme(preference);
  for (const notifyChange of listeners) notifyChange();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useThemePreference = () =>
  useSyncExternalStore(subscribe, readTheme, () => parseThemePreference(null));

export function followSystemTheme() {
  const query = systemQuery();
  const update = () => applyTheme(readTheme());
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
