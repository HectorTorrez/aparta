import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { isFixtureName, type FixtureName } from "../domain/fixtures";

const PARAM = "data";
const SESSION_KEY = "aparta-fixture";

export const fixtureToggleEnabled =
  __DEV__ && Platform.OS === "web" && typeof window !== "undefined";

function readSession(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSession(name: FixtureName) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, name);
  } catch {
    return;
  }
}

function readInitialFixture(): FixtureName {
  if (!fixtureToggleEnabled) return "real";
  const fromUrl = new URLSearchParams(window.location.search).get(PARAM);
  if (isFixtureName(fromUrl)) return fromUrl;
  const fromSession = readSession();
  return isFixtureName(fromSession) ? fromSession : "real";
}

function writeUrl(name: FixtureName) {
  const url = new URL(window.location.href);
  if (name === "real") url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, name);
  window.history.replaceState(window.history.state, "", url);
}

let current = readInitialFixture();
const listeners = new Set<() => void>();

const getFixture = () => current;

function subscribeFixture(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setFixture(name: FixtureName) {
  if (!fixtureToggleEnabled || name === current) return;
  current = name;
  writeUrl(name);
  writeSession(name);
  for (const listener of listeners) listener();
}

export const useFixture = () =>
  useSyncExternalStore(subscribeFixture, getFixture, getFixture);
