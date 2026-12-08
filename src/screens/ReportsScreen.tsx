import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../components/QueryState";
import { Segmented } from "../components/Segmented";
import { Btn, Icon } from "../components/ui";
import {
  buildReport,
  REPORT_PERIOD_LABELS,
  REPORT_PERIODS,
  type ReportPeriod,
} from "../domain/reports";
import { CollectionChart } from "../features/reports/CollectionChart";
import { PortfolioSection } from "../features/reports/PortfolioSection";
import {
  CategoriesSection,
  ClientsRankingSection,
  TopProductsSection,
} from "../features/reports/RankingsSection";
import {
  InventorySection,
  ReportHeroCard,
} from "../features/reports/ReportHeroCard";
import { EMPTY_CLIENTS, useClientsQuery } from "../queries/clientQueries";
import {
  EMPTY_PRODUCTS,
  useProductIndex,
  useProductsQuery,
} from "../queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "../queries/profileQueries";
import { classifyQueryState, combineQueryStates } from "../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../queries/reservationQueries";
import { selectionFeedback } from "../services/feedback";
import { shareReportSummary } from "../services/reportSummary";
import { useFixture } from "../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { useNotify } from "../state/ToastProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { today } from "../utils/dates";

const openNewReservation = () => router.push("/new");
const openProductForm = () => router.push("/product");

function ReportsEmptyState({ hasProducts }: { hasProducts: boolean }) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon name="bar-chart-outline" size={30} color={colors.accent} />
      </View>
      <Text style={s.emptyTitle}>Tus estadísticas aparecerán aquí</Text>
      <Text style={s.emptyText}>
        Crea tu primer apartado y registra abonos para ver cobros, productos
        líderes y la salud de tu cartera.
      </Text>
      <View style={s.emptyAction}>
        <Btn
          label={
            hasProducts ? "Crear primer apartado" : "Agregar un producto"
          }
          onPress={hasProducts ? openNewReservation : openProductForm}
        />
      </View>
    </View>
  );
}

export function ReportsScreen() {
  const fixture = useFixture();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const profileQuery = useProfileQuery();
  const productsQuery = useProductsQuery();
  const reservationsQuery = useReservationsQuery();
  const clientsQuery = useClientsQuery();
  const products = useProductIndex();
  const notify = useNotify();
  const [period, setPeriod] = useState<ReportPeriod>("30d");
  const [refreshing, setRefreshing] = useState(false);
  const day = today();

  const profile = profileQuery.data ?? EMPTY_PROFILE;
  const productList = productsQuery.data ?? EMPTY_PRODUCTS;
  const reservationList = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const clientList = clientsQuery.data ?? EMPTY_CLIENTS;

  const report = useMemo(
    () =>
      buildReport(
        {
          clients: clientList,
          products: productList,
          reservations: reservationList,
        },
        day,
        period,
        products,
      ),
    [clientList, productList, reservationList, day, period, products],
  );

  const combined = combineQueryStates([
    profileQuery,
    productsQuery,
    reservationsQuery,
    clientsQuery,
  ]);
  const hasData =
    profileQuery.data !== undefined &&
    productsQuery.data !== undefined &&
    reservationsQuery.data !== undefined &&
    clientsQuery.data !== undefined;
  const queryState = classifyQueryState(combined, {
    hasData,
    isEmpty: !report.hasAnyData,
    fallbackError: "No pudimos cargar los reportes de tu negocio.",
    ignoreStale: fixture !== "real",
  });

  const refetchAll = useCallback(async () => {
    await Promise.all([
      profileQuery.refetch(),
      productsQuery.refetch(),
      reservationsQuery.refetch(),
      clientsQuery.refetch(),
    ]);
  }, [profileQuery, productsQuery, reservationsQuery, clientsQuery]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchAll();
    } finally {
      setRefreshing(false);
    }
  }, [refetchAll]);

  const handleShare = useCallback(() => {
    selectionFeedback();
    void shareReportSummary(profile.name, report, day, notify);
  }, [profile.name, report, day, notify]);

  const selectAllPeriod = useCallback(() => setPeriod("all"), []);

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando reportes..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ??
          "No pudimos cargar los reportes de tu negocio."
        }
        onRetry={() => void refetchAll()}
      />
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
      style={s.screen}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.accent}
        />
      }
    >
      <QuerySyncBanner
        banner={queryState.banner}
        onRefresh={() => void refetchAll()}
      />

      {!report.hasAnyData ? (
        <ReportsEmptyState hasProducts={productList.length > 0} />
      ) : (
        <>
          <Segmented
            options={REPORT_PERIODS}
            value={period}
            onChange={setPeriod}
            labels={REPORT_PERIOD_LABELS}
          />
          <ReportHeroCard
            storeName={profile.name}
            period={period}
            periodLabel={report.periodLabel}
            summary={report.periodSummary}
            onShare={handleShare}
          />
          <CollectionChart
            series={report.series}
            peakBucket={report.peakBucket}
            period={period}
            hasAnyData={report.hasAnyData}
            onSelectAll={selectAllPeriod}
          />
          <PortfolioSection portfolio={report.portfolio} />
          <TopProductsSection products={report.topProducts} />
          <CategoriesSection categories={report.categories} />
          <ClientsRankingSection
            topClients={report.topClients}
            topDebtors={report.topDebtors}
          />
          <InventorySection inventory={report.inventory} />
        </>
      )}
    </ScrollView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  screen: { backgroundColor: C.bg },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: TAB_BAR_CLEARANCE,
    gap: 20,
  },
  empty: {
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: C.dark,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 21,
    color: C.secondary,
    textAlign: "center",
  },
  emptyAction: { width: "100%", paddingTop: 8 },
  });
