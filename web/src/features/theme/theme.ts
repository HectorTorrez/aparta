import {
  parseThemePreference,
  resolveColorScheme,
  type ThemePreference,
} from "@domain/theme";
import { useSyncExternalStore } from "react";

const THEME_KEY = "aparta-theme";
const LIGHT_CHROME = "#f5f5f7";
const DARK_CHROME = "#0b0b0d";

export const themeScript = `(()=>{let p;try{p=localStorage.getItem("${THEME_KEY}")}catch{}const d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);if(p==="dark"||p==="light"){const c=d?"${DARK_CHROME}":"${LIGHT_CHROME}";document.querySelectorAll('meta[name="theme-color"]').forEach((m)=>m.setAttribute("content",c))}})()`;

const listeners = new Set<() => void>();

const systemQuery = () => matchMedia("(prefers-color-scheme: dark)");

export const readTheme = () =>
  parseThemePreference(localStorage.getItem(THEME_KEY));

function syncThemeColor(preference: ThemePreference, scheme: "light" | "dark") {
  const metas = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  for (const meta of metas) {
    if (preference === "system") {
      meta.content = meta.media.includes("dark") ? DARK_CHROME : LIGHT_CHROME;
    } else {
      meta.content = scheme === "dark" ? DARK_CHROME : LIGHT_CHROME;
    }
  }
}

export function applyTheme(preference: ThemePreference) {
  const scheme = resolveColorScheme(
    preference,
    systemQuery().matches ? "dark" : "light",
  );
  document.documentElement.classList.toggle("dark", scheme === "dark");
  syncThemeColor(preference, scheme);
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
