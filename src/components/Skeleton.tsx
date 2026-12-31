import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Skeleton, SkeletonBlock } from "./arc/skeleton";
import { useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

function LoadingScreen({
  label,
  style,
  gap,
  children,
}: {
  label: string;
  style: StyleProp<ViewStyle>;
  gap: number;
  children: ReactNode;
}) {
  return (
    <View style={style}>
      <Skeleton
        loading
        loadingLabel={label}
        placeholder={<View style={{ gap }}>{children}</View>}
      />
    </View>
  );
}

export function SummarySkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <LoadingScreen style={s.summaryRoot} label="Cargando resumen" gap={26}>
      <SkeletonBlock height={122} radius={22} />
      <View style={s.section}>
        <SkeletonBlock width={160} height={22} radius={8} />
        <View style={s.row}>
          <SkeletonBlock width={48} height={48} radius={12} />
          <View style={s.rowText}>
            <SkeletonBlock width="62%" height={16} radius={7} />
            <SkeletonBlock width="42%" height={13} radius={6} />
          </View>
          <SkeletonBlock width={78} height={32} radius={999} />
        </View>
        <View style={s.row}>
          <SkeletonBlock width={48} height={48} radius={12} />
          <View style={s.rowText}>
            <SkeletonBlock width="54%" height={16} radius={7} />
            <SkeletonBlock width="38%" height={13} radius={6} />
          </View>
          <SkeletonBlock width={78} height={32} radius={999} />
        </View>
        <View style={s.row}>
          <SkeletonBlock width={48} height={48} radius={12} />
          <View style={s.rowText}>
            <SkeletonBlock width="68%" height={16} radius={7} />
            <SkeletonBlock width="48%" height={13} radius={6} />
          </View>
          <SkeletonBlock width={78} height={32} radius={999} />
        </View>
      </View>
    </LoadingScreen>
  );
}

export function ReservationsSkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <LoadingScreen style={s.listRoot} label="Cargando apartados" gap={14}>
      <SkeletonBlock height={44} radius={12} />
      <View style={s.chipsRow}>
        <SkeletonBlock width={86} height={34} radius={999} />
        <SkeletonBlock width={86} height={34} radius={999} />
        <SkeletonBlock width={94} height={34} radius={999} />
      </View>
      <View style={s.cardsStack}>
        <SkeletonBlock height={168} radius={20} />
        <SkeletonBlock height={168} radius={20} />
      </View>
    </LoadingScreen>
  );
}

export function ReportsSkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <LoadingScreen style={s.reportsRoot} label="Cargando reportes" gap={28}>
      <SkeletonBlock height={40} radius={12} />
      <SkeletonBlock height={182} radius={22} />
      <SkeletonBlock height={210} radius={18} />
    </LoadingScreen>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    summaryRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 20,
      paddingTop: 10,
    },
    listRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 20,
      paddingTop: 12,
    },
    reportsRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 20,
      paddingTop: 12,
    },
    section: {
      gap: 14,
      paddingTop: 4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 4,
    },
    rowText: {
      flex: 1,
      gap: 6,
    },
    chipsRow: {
      flexDirection: "row",
      gap: 8,
    },
    cardsStack: {
      gap: 14,
      paddingTop: 4,
    },
  });
