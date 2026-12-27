import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

const PulseView = createCSSAnimatedComponent(View);

const SHIMMER_KEYFRAMES = {
  "0%": { opacity: 0.42 },
  "50%": { opacity: 0.92 },
  "100%": { opacity: 0.42 },
};

export function SkeletonBlock({
  width,
  height,
  radius = 10,
  style,
}: {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  return (
    <PulseView
      style={[
        s.block,
        {
          width,
          height,
          borderRadius: radius,
          animationName: reduced ? undefined : SHIMMER_KEYFRAMES,
          animationDuration: "1400ms",
          animationIterationCount: "infinite",
          animationTimingFunction: "ease-in-out",
        },
        style,
      ]}
    />
  );
}

export function SummarySkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.summaryRoot} accessibilityRole="progressbar" accessibilityLabel="Cargando resumen">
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
    </View>
  );
}

export function ReservationsSkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.listRoot} accessibilityRole="progressbar" accessibilityLabel="Cargando apartados">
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
    </View>
  );
}

export function ReportsSkeleton() {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.reportsRoot} accessibilityRole="progressbar" accessibilityLabel="Cargando reportes">
      <SkeletonBlock height={40} radius={12} />
      <SkeletonBlock height={182} radius={22} />
      <SkeletonBlock height={210} radius={18} />
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    block: {
      backgroundColor: C.fill,
    },
    summaryRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 20,
      paddingTop: 10,
      gap: 26,
    },
    listRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 14,
    },
    reportsRoot: {
      flex: 1,
      backgroundColor: C.bg,
      paddingHorizontal: 16,
      paddingTop: 12,
      gap: 28,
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
