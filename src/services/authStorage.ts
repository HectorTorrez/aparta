import AsyncStorage from "@react-native-async-storage/async-storage";
import { parseStoredSession, type AuthSession } from "../domain/auth";

const SESSION_KEY = "aparta-auth-session-v1";
const BIOMETRIC_SESSIONS_KEY = "aparta-biometric-sessions-v2";

export async function loadAuthSession(): Promise<AuthSession | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? parseStoredSession(raw) : null;
}

export async function saveAuthSession(session: AuthSession): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function clearAuthSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function loadBiometricSessions(): Promise<AuthSession[]> {
  const raw = await AsyncStorage.getItem(BIOMETRIC_SESSIONS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sessions: AuthSession[] = [];
    for (const item of parsed) {
      const valid = parseStoredSession(JSON.stringify(item));
      if (valid) sessions.push(valid);
    }
    return sessions;
  } catch {
    return [];
  }
}

export async function upsertBiometricSession(
  session: AuthSession,
): Promise<AuthSession[]> {
  const existing = await loadBiometricSessions();
  const next = [
    session,
    ...existing.filter((item) => item.user.id !== session.user.id),
  ];
  await AsyncStorage.setItem(BIOMETRIC_SESSIONS_KEY, JSON.stringify(next));
  return next;
}

export async function removeBiometricSession(
  userId: string,
): Promise<AuthSession[]> {
  const existing = await loadBiometricSessions();
  const next = existing.filter((item) => item.user.id !== userId);
  await AsyncStorage.setItem(BIOMETRIC_SESSIONS_KEY, JSON.stringify(next));
  return next;
}
