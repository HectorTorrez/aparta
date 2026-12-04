import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";

export type BiometricCapability = {
  available: boolean;
  label: string;
  icon: "scan-outline" | "finger-print-outline";
};

const UNAVAILABLE: BiometricCapability = {
  available: false,
  label: "Biometría",
  icon: "finger-print-outline",
};

export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === "web") return UNAVAILABLE;
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    if (!hasHardware || !isEnrolled) return UNAVAILABLE;
    const hasFace = types.includes(
      LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
    );
    const hasFinger = types.includes(
      LocalAuthentication.AuthenticationType.FINGERPRINT,
    );
    if (hasFace) {
      return {
        available: true,
        label: Platform.OS === "ios" ? "Face ID" : "Reconocimiento facial",
        icon: "scan-outline",
      };
    }
    if (hasFinger) {
      return {
        available: true,
        label: Platform.OS === "ios" ? "Touch ID" : "Huella digital",
        icon: "finger-print-outline",
      };
    }
    return {
      available: true,
      label: "Biometría",
      icon: "finger-print-outline",
    };
  } catch {
    return UNAVAILABLE;
  }
}

export async function authenticateWithBiometrics(
  promptMessage: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (Platform.OS === "web") {
    return {
      ok: false,
      error: "La biometría no está disponible en el navegador.",
    };
  }
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: "Cancelar",
      fallbackLabel: "Usar código",
      disableDeviceFallback: false,
    });
    if (result.success) return { ok: true };
    if (result.error === "user_cancel" || result.error === "system_cancel") {
      return { ok: false, error: "" };
    }
    return {
      ok: false,
      error: "No pudimos verificar tu identidad. Intenta de nuevo.",
    };
  } catch {
    return {
      ok: false,
      error: "No pudimos iniciar la verificación biométrica.",
    };
  }
}
