import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  isSessionExpired,
  isSessionRejected,
  type AuthSession,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from "../domain/auth";
import { extractHttpStatus } from "../queries/queryState";
import {
  deleteAccount as deleteRemoteAccount,
  loginWithEmail,
  loginWithSocial,
  logoutAuthSession,
  refreshAuthSession,
  registerWithEmail,
  requestPasswordReset,
  resetPassword,
} from "../services/authApi";
import {
  clearAuthSession,
  loadAuthSession,
  loadBiometricSessions,
  removeBiometricSession,
  saveAuthSession,
  upsertBiometricSession,
} from "../services/authStorage";
import {
  authenticateWithBiometrics,
  getBiometricCapability,
  type BiometricCapability,
} from "../services/biometrics";
import { clearProductPhotos } from "../services/productPhoto";

const BIOMETRIC_CHOICE_TTL_MS = 60_000;
const LEGACY_STORE_KEY = "aparta-store-v1";

export type BiometricStatus = {
  capability: BiometricCapability;
  enabled: boolean;
  count: number;
};

export type BiometricSignInResult =
  | { kind: "cancelled" }
  | { kind: "signed_in"; session: AuthSession }
  | { kind: "choose"; accounts: AuthUser[] };

export type AuthActions = {
  signIn: (input: LoginInput) => Promise<AuthSession>;
  register: (input: RegisterInput) => Promise<AuthSession>;
  signInWithSocial: (
    provider: "google" | "apple",
  ) => Promise<AuthSession | null>;
  signInWithBiometrics: () => Promise<BiometricSignInResult>;
  completeBiometricAccount: (userId: string) => Promise<AuthSession>;
  setBiometricEnabled: (enabled: boolean) => Promise<boolean>;
  requestReset: (email: string) => Promise<void>;
  resetPassword: (token: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  endRejectedSession: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  setSession: (session: AuthSession) => Promise<void>;
};

const DEFAULT_BIOMETRICS: BiometricStatus = {
  capability: {
    available: false,
    label: "Biometría",
    icon: "finger-print-outline",
  },
  enabled: false,
  count: 0,
};

const SessionContext = createContext<AuthSession | null>(null);
const ActionsContext = createContext<AuthActions | null>(null);
const BiometricsContext = createContext<BiometricStatus>(DEFAULT_BIOMETRICS);
const ReadyContext = createContext(false);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [biometricSessions, setBiometricSessions] = useState<AuthSession[]>([]);
  const [capability, setCapability] = useState<BiometricCapability>(
    DEFAULT_BIOMETRICS.capability,
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void getBiometricCapability()
      .then((found) => {
        if (mounted) setCapability(found);
      })
      .catch(() => {});
    Promise.all([loadAuthSession(), loadBiometricSessions()])
      .then(async ([stored, saved]) => {
        if (!mounted) return;
        setBiometricSessions(saved);
        if (!stored) return;
        if (isSessionExpired(stored) && !stored.refreshToken) {
          await clearAuthSession();
          return;
        }
        setSessionState(stored);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const hasCurrentUserBiometric = useMemo(
    () =>
      session !== null &&
      biometricSessions.some((item) => item.user.id === session.user.id),
    [session, biometricSessions],
  );

  const biometrics = useMemo<BiometricStatus>(
    () => ({
      capability,
      count: biometricSessions.length,
      enabled:
        capability.available &&
        (session === null
          ? biometricSessions.length > 0
          : hasCurrentUserBiometric),
    }),
    [capability, biometricSessions.length, session, hasCurrentUserBiometric],
  );

  const stateRef = useRef({
    session,
    biometricSessions,
    capability,
    hasCurrentUserBiometric,
  });
  const biometricVerifiedAtRef = useRef<number | null>(null);
  useEffect(() => {
    stateRef.current = {
      session,
      biometricSessions,
      capability,
      hasCurrentUserBiometric,
    };
  }, [session, biometricSessions, capability, hasCurrentUserBiometric]);

  const actions = useMemo<AuthActions>(() => {
    const activateSession = async (
      target: AuthSession,
    ): Promise<AuthSession> => {
      let restored = target;
      if (isSessionExpired(restored) && restored.refreshToken) {
        restored = await refreshAuthSession(restored.refreshToken).catch(
          async (cause) => {
            if (!isSessionRejected(extractHttpStatus(cause))) throw cause;
            setBiometricSessions(await removeBiometricSession(target.user.id));
            throw new Error(
              "Tu acceso guardado venció. Inicia sesión con tu contraseña.",
            );
          },
        );
        const updated = await upsertBiometricSession(restored);
        setBiometricSessions(updated);
      }
      await saveAuthSession(restored);
      setSessionState(restored);
      return restored;
    };

    return {
      signIn: async (input) => {
        const next = await loginWithEmail(input);
        await saveAuthSession(next);
        if (
          stateRef.current.biometricSessions.some(
            (item) => item.user.id === next.user.id,
          )
        ) {
          const updated = await upsertBiometricSession(next);
          setBiometricSessions(updated);
        }
        setSessionState(next);
        return next;
      },
      register: async (input) => {
        return registerWithEmail(input);
      },
      signInWithSocial: async (provider) => {
        const next = await loginWithSocial(provider);
        if (next) {
          await saveAuthSession(next);
          if (
            stateRef.current.biometricSessions.some(
              (item) => item.user.id === next.user.id,
            )
          ) {
            const updated = await upsertBiometricSession(next);
            setBiometricSessions(updated);
          }
          setSessionState(next);
        }
        return next;
      },
      signInWithBiometrics: async () => {
        const { capability: cap, biometricSessions: list } = stateRef.current;
        if (!cap.available || list.length === 0) {
          throw new Error(
            "Inicia sesión primero y activa la biometría en tu perfil.",
          );
        }
        const check = await authenticateWithBiometrics(
          `Ingresar a Aparta con ${cap.label}`,
        );
        if (!check.ok) {
          if (check.error) throw new Error(check.error);
          return { kind: "cancelled" };
        }
        if (list.length > 1) {
          biometricVerifiedAtRef.current = Date.now();
          return {
            kind: "choose",
            accounts: list.map((item) => item.user),
          };
        }
        biometricVerifiedAtRef.current = null;
        const restored = await activateSession(list[0]);
        return { kind: "signed_in", session: restored };
      },
      completeBiometricAccount: async (userId) => {
        const verifiedAt = biometricVerifiedAtRef.current;
        if (!verifiedAt || Date.now() - verifiedAt > BIOMETRIC_CHOICE_TTL_MS) {
          biometricVerifiedAtRef.current = null;
          throw new Error("Vuelve a verificar tu identidad biométrica.");
        }
        biometricVerifiedAtRef.current = null;
        const target = stateRef.current.biometricSessions.find(
          (item) => item.user.id === userId,
        );
        if (!target) {
          throw new Error("No encontramos esta cuenta guardada.");
        }
        return activateSession(target);
      },
      setBiometricEnabled: async (enabled) => {
        const { session: current, capability: cap } = stateRef.current;
        if (!current) return false;
        if (!enabled) {
          const updated = await removeBiometricSession(current.user.id);
          setBiometricSessions(updated);
          return false;
        }
        if (!cap.available) return false;
        const check = await authenticateWithBiometrics(
          `Activar inicio de sesión con ${cap.label}`,
        );
        if (!check.ok) {
          if (check.error) throw new Error(check.error);
          return false;
        }
        const updated = await upsertBiometricSession(current);
        setBiometricSessions(updated);
        return true;
      },
      requestReset: async (email) => {
        await requestPasswordReset(email);
      },
      resetPassword: async (token, newPassword) => {
        await resetPassword(token, newPassword);
      },
      signOut: async () => {
        const { session: current, hasCurrentUserBiometric: keepSession } =
          stateRef.current;
        biometricVerifiedAtRef.current = null;
        await clearAuthSession();
        setSessionState(null);
        if (current && !keepSession)
          await logoutAuthSession(current.accessToken, current.refreshToken);
      },
      endRejectedSession: async () => {
        const { session: current } = stateRef.current;
        biometricVerifiedAtRef.current = null;
        await clearAuthSession();
        if (current)
          setBiometricSessions(await removeBiometricSession(current.user.id));
        setSessionState(null);
      },
      deleteAccount: async () => {
        const { session: current } = stateRef.current;
        if (!current) return;
        const active =
          isSessionExpired(current) && current.refreshToken
            ? await refreshAuthSession(current.refreshToken)
            : current;
        if (active !== current) {
          await saveAuthSession(active);
          setSessionState(active);
        }
        await deleteRemoteAccount(active.accessToken);
        const updated = await removeBiometricSession(current.user.id);
        setBiometricSessions(updated);
        clearProductPhotos();
        await AsyncStorage.removeItem(LEGACY_STORE_KEY).catch(() => {});
        await clearAuthSession();
        setSessionState(null);
      },
      setSession: async (next) => {
        await saveAuthSession(next);
        if (
          stateRef.current.biometricSessions.some(
            (item) => item.user.id === next.user.id,
          )
        ) {
          const updated = await upsertBiometricSession(next);
          setBiometricSessions(updated);
        }
        setSessionState(next);
      },
    };
  }, []);

  return (
    <ReadyContext.Provider value={ready}>
      <BiometricsContext.Provider value={biometrics}>
        <ActionsContext.Provider value={actions}>
          <SessionContext.Provider value={session}>
            {children}
          </SessionContext.Provider>
        </ActionsContext.Provider>
      </BiometricsContext.Provider>
    </ReadyContext.Provider>
  );
}

export const useAuthSession = () => useContext(SessionContext);

export const useAuthBiometrics = () => useContext(BiometricsContext);

export const useAuthReady = () => useContext(ReadyContext);

export const useAuthActions = () => {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("useAuthActions requires AuthProvider");
  return actions;
};
