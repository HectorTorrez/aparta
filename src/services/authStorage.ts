import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { parseStoredSession, type AuthSession } from "../domain/auth";

const LEGACY_SESSION_KEY = "aparta-auth-session-v1";
const LEGACY_BIOMETRIC_KEY = "aparta-biometric-sessions-v2";

const SESSION_KEY = "aparta_auth_session_v2";
const BIOMETRIC_INDEX_KEY = "aparta_biometric_index_v3";
const BIOMETRIC_ITEM_PREFIX = "aparta_bio_v3_";

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const useSecureStore = () => Platform.OS !== "web";

const biometricItemKey = (userId: string) =>
  `${BIOMETRIC_ITEM_PREFIX}${userId.replace(/[^A-Za-z0-9._-]/g, "_")}`;

async function getSecureItem(key: string): Promise<string | null> {
  if (!useSecureStore()) {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key, SECURE_OPTIONS);
}

async function setSecureItem(key: string, value: string): Promise<void> {
  if (!useSecureStore()) {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, SECURE_OPTIONS);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (!useSecureStore()) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
}

async function readBiometricIndex(): Promise<string[]> {
  const raw = await getSecureItem(BIOMETRIC_INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];
  } catch {
    return [];
  }
}

async function writeBiometricIndex(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    await deleteSecureItem(BIOMETRIC_INDEX_KEY);
    return;
  }
  await setSecureItem(BIOMETRIC_INDEX_KEY, JSON.stringify(ids));
}

async function migrateLegacySession(): Promise<AuthSession | null> {
  const legacyRaw = await AsyncStorage.getItem(LEGACY_SESSION_KEY);
  if (!legacyRaw) return null;
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY);
  const parsed = parseStoredSession(legacyRaw);
  if (parsed) {
    await saveAuthSession(parsed);
  }
  return parsed;
}

async function migrateLegacyBiometricSessions(): Promise<AuthSession[]> {
  const legacyRaw = await AsyncStorage.getItem(LEGACY_BIOMETRIC_KEY);
  if (!legacyRaw) return [];
  await AsyncStorage.removeItem(LEGACY_BIOMETRIC_KEY);
  try {
    const parsed = JSON.parse(legacyRaw);
    if (!Array.isArray(parsed)) return [];
    const sessions: AuthSession[] = [];
    const ids: string[] = [];
    for (const item of parsed) {
      const valid = parseStoredSession(JSON.stringify(item));
      if (valid && !ids.includes(valid.user.id)) {
        sessions.push(valid);
        ids.push(valid.user.id);
        await setSecureItem(biometricItemKey(valid.user.id), JSON.stringify(valid));
      }
    }
    await writeBiometricIndex(ids);
    return sessions;
  } catch {
    return [];
  }
}

export async function loadAuthSession(): Promise<AuthSession | null> {
  const raw = await getSecureItem(SESSION_KEY);
  if (raw) {
    return parseStoredSession(raw);
  }
  return migrateLegacySession();
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  await setSecureItem(SESSION_KEY, JSON.stringify(session));
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
}

export async function clearAuthSession(): Promise<void> {
  await deleteSecureItem(SESSION_KEY);
  await AsyncStorage.removeItem(LEGACY_SESSION_KEY).catch(() => {});
}

export async function loadBiometricSessions(): Promise<AuthSession[]> {
  const ids = await readBiometricIndex();
  if (ids.length === 0) {
    return migrateLegacyBiometricSessions();
  }
  const sessions: AuthSession[] = [];
  for (const id of ids) {
    const raw = await getSecureItem(biometricItemKey(id));
    if (!raw) continue;
    const valid = parseStoredSession(raw);
    if (valid) sessions.push(valid);
  }
  return sessions;
}

export async function upsertBiometricSession(
  session: AuthSession,
): Promise<AuthSession[]> {
  const existing = await loadBiometricSessions();
  const next = [
    session,
    ...existing.filter((item) => item.user.id !== session.user.id),
  ];
  await setSecureItem(biometricItemKey(session.user.id), JSON.stringify(session));
  await writeBiometricIndex(next.map((item) => item.user.id));
  await AsyncStorage.removeItem(LEGACY_BIOMETRIC_KEY).catch(() => {});
  return next;
}

export async function removeBiometricSession(
  userId: string,
): Promise<AuthSession[]> {
  const existing = await loadBiometricSessions();
  const next = existing.filter((item) => item.user.id !== userId);
  await deleteSecureItem(biometricItemKey(userId));
  await writeBiometricIndex(next.map((item) => item.user.id));
  return next;
}
