import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { SyncBannerState } from "../queries/queryState";
import { C } from "../theme";
import { Btn, Icon } from "./ui";

export function QueryLoadingState({
  label = "Cargando datos...",
}: {
  label?: string;
}) {
  return (
    <View style={s.center} accessibilityRole="progressbar">
      <ActivityIndicator color={C.accent} size="small" />
      <Text style={s.loadingText}>{label}</Text>
    </View>
  );
}

export function QueryErrorState({
  title = "No pudimos cargar tus datos",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={s.center}>
      <View style={s.errorIcon}>
        <Icon name="cloud-offline-outline" size={28} color={C.danger} />
      </View>
      <Text style={s.errorTitle}>{title}</Text>
      <Text style={s.errorText}>{message}</Text>
      <View style={s.retryWrap}>
        <Btn label="Reintentar" onPress={onRetry} />
      </View>
    </View>
  );
}

export function QuerySyncBanner({
  banner,
  onRefresh,
}: {
  banner: SyncBannerState;
  onRefresh: () => void;
}) {
  if (banner.kind === "none") return null;

  if (banner.kind === "background-refetch") {
    return (
      <View
        style={[s.banner, s.bannerInfo]}
        accessibilityLiveRegion="polite"
      >
        <ActivityIndicator color={C.accent} size="small" />
        <Text style={[s.bannerText, s.bannerInfoText]}>
          Actualizando en segundo plano…
        </Text>
      </View>
    );
  }

  if (banner.kind === "stale-error") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reintentar actualización"
        onPress={onRefresh}
        style={({ pressed }) => [
          s.banner,
          s.bannerError,
          pressed && s.pressed,
        ]}
      >
        <Icon name="alert-circle-outline" size={16} color={C.danger} />
        <Text style={[s.bannerText, s.bannerErrorText]} numberOfLines={2}>
          {banner.message}
        </Text>
        <Text style={s.bannerActionError}>Reintentar</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Actualizar datos"
      onPress={onRefresh}
      style={({ pressed }) => [
        s.banner,
        s.bannerStale,
        pressed && s.pressed,
      ]}
    >
      <Icon name="time-outline" size={15} color={C.secondary} />
      <Text style={[s.bannerText, s.bannerStaleText]}>
        Datos sin actualizar
      </Text>
      <Text style={s.bannerAction}>Actualizar</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 64,
    gap: 10,
    backgroundColor: C.surface,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "500",
    color: C.secondary,
  },
  errorIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.dark,
    textAlign: "center",
  },
  errorText: {
    fontSize: 15,
    lineHeight: 21,
    color: C.secondary,
    textAlign: "center",
  },
  retryWrap: {
    alignSelf: "stretch",
    paddingTop: 10,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  bannerInfo: {
    backgroundColor: C.accentSoft,
  },
  bannerError: {
    backgroundColor: C.dangerSoft,
  },
  bannerStale: {
    backgroundColor: C.fill,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  bannerInfoText: {
    color: C.accent,
  },
  bannerErrorText: {
    color: C.danger,
  },
  bannerStaleText: {
    color: C.secondary,
  },
  bannerAction: {
    fontSize: 13,
    fontWeight: "600",
    color: C.accent,
  },
  bannerActionError: {
    fontSize: 13,
    fontWeight: "600",
    color: C.danger,
  },
  pressed: { opacity: 0.7 },
});
