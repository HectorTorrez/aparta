import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { SyncBannerState } from "../queries/queryState";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";
import {
  ReportsSkeleton,
  ReservationsSkeleton,
  SkeletonBlock,
  SummarySkeleton,
} from "./Skeleton";
import { Btn, Icon } from "./ui";

export type LoadingVariant = "default" | "summary" | "reservations" | "reports";

export function QueryLoadingState({
  label = "Cargando datos...",
  variant = "default",
}: {
  label?: string;
  variant?: LoadingVariant;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  if (variant === "summary") return <SummarySkeleton />;
  if (variant === "reservations") return <ReservationsSkeleton />;
  if (variant === "reports") return <ReportsSkeleton />;
  return (
    <View style={s.center} accessibilityRole="progressbar">
      <ActivityIndicator color={colors.accent} size="small" />
      <Text style={s.loadingText}>{label}</Text>
    </View>
  );
}

export function QueryErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.center}>
      <Text style={s.errorTitle}>{message}</Text>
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
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  if (banner.kind === "none") return null;
  if (banner.kind === "background-refetch") {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Actualizando datos"
        pointerEvents="none"
        style={s.refetching}
      >
        <SkeletonBlock width={44} height={3} radius={2} style={s.refetchBar} />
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
        <Icon name="alert-circle-outline" size={16} color={colors.danger} />
        <Text style={[s.bannerText, s.bannerErrorText]} numberOfLines={2}>
          {banner.message}
        </Text>
        <Icon name="refresh" size={16} color={colors.danger} />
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
      <Icon name="time-outline" size={15} color={colors.secondary} />
      <Text style={[s.bannerText, s.bannerStaleText]}>
        Actualizar datos
      </Text>
      <Icon name="refresh" size={16} color={colors.accent} />
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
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
    errorTitle: {
      fontSize: 20,
      fontWeight: "700",
      letterSpacing: -0.5,
      color: C.dark,
      textAlign: "center",
    },
    retryWrap: {
      alignSelf: "stretch",
      paddingTop: 10,
    },
    refetching: {
      position: "absolute",
      top: -9,
      left: 0,
      right: 0,
      alignItems: "center",
    },
    refetchBar: { backgroundColor: C.accent },
    banner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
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
    bannerErrorText: {
      color: C.danger,
    },
    bannerStaleText: {
      color: C.secondary,
    },
    pressed: { opacity: 0.7 },
  });
