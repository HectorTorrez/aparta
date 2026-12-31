import { cn } from "cn";
import { PRO_PRICING } from "@domain/plans";
import {
  buildReport,
  buildReportSummary,
  REPORT_PERIOD_LABELS,
  REPORT_PERIODS,
  type ClientStat,
  type Report,
} from "@domain/reports";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { count, money } from "@utils/format";
import { ChevronRight, Copy } from "lucide-react";
import { useMemo } from "react";
import { ButtonLink } from "@/components/ButtonLink";
import { Segmented } from "@/components/Segmented";
import {
  DetailRow,
  EmptyState,
  MoneyAmount,
  PageHeader,
  ProductThumb,
} from "@/components/display";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CollectionChart } from "@/features/reports/CollectionChart";
import { ReportCard } from "@/features/reports/ReportCard";
import { copyText } from "@/lib/browser";
import { CLIENT_TABS, reportSearch, type ClientTab } from "@/lib/search";
import { billingQuery } from "@/queries/billing";
import { useClients } from "@/queries/clients";
import { useProductIndex, useProducts } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/reportes")({
  validateSearch: reportSearch,
  head: () => ({ meta: [{ title: "Reportes · Aparta" }] }),
  component: Reports,
});

function deltaText(delta: number) {
  if (delta > 0) return `${count(delta)}% más que el periodo anterior`;
  if (delta < 0) return `${count(-delta)}% menos que el periodo anterior`;
  return "Igual que el periodo anterior";
}

const reservationsText = (value: number) =>
  `${count(value)} ${value === 1 ? "apartado" : "apartados"}`;

function Reports() {
  const { name } = useProfile();
  const catalog = useProducts();
  const reservations = useReservations();
  const clients = useClients();
  const products = useProductIndex();
  const { periodo = "30d" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = today();
  const report = useMemo(
    () =>
      buildReport(
        { clients, products: catalog, reservations },
        day,
        periodo,
        products,
      ),
    [clients, catalog, reservations, day, periodo, products],
  );

  if (!report.hasAnyData)
    return (
      <>
        <PageHeader title="Reportes" />
        <EmptyState
          title="Aún no hay ventas que reportar"
          body="Aquí verás cuánto cobras, qué productos se apartan más y quién te debe."
        >
          {catalog.length > 0 ? (
            <ButtonLink to="/apartados/nuevo">Crear apartado</ButtonLink>
          ) : (
            <ButtonLink to="/productos/nuevo">Agregar producto</ButtonLink>
          )}
        </EmptyState>
      </>
    );

  const { periodSummary: summary } = report;
  const delta = summary.collectedDeltaPercent;
  return (
    <>
      <PageHeader title="Reportes">
        <Segmented
          label="Periodo"
          options={REPORT_PERIODS}
          value={periodo}
          labels={REPORT_PERIOD_LABELS}
          onChange={(next) =>
            void navigate({
              search: (previous) => ({ ...previous, periodo: next }),
              replace: true,
            })
          }
        />
      </PageHeader>
      <div className="grid gap-6">
        <Card>
          <CardContent>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-base font-medium text-muted-foreground">
                  Cobrado
                </p>
                <MoneyAmount
                  value={summary.collected}
                  className="mt-1 block text-5xl"
                />
              </div>
              <Button
                variant="secondary"
                onClick={() =>
                  void copyText(
                    buildReportSummary(name, report, day),
                    "Reporte copiado.",
                  )
                }
              >
                <Copy aria-hidden /> Copiar reporte
              </Button>
            </div>
            <div className="mt-3 mb-6 text-base text-muted-foreground">
              {delta !== null && (
                <p
                  className={cn(
                    delta > 0 && "text-success",
                    delta < 0 && "text-destructive",
                  )}
                >
                  {deltaText(delta)}
                </p>
              )}
              {summary.reservationsCreated > 0 && (
                <p>
                  Vendiste {money(summary.soldTotal)} en{" "}
                  {reservationsText(summary.reservationsCreated)}
                </p>
              )}
            </div>
            {summary.collected > 0 ? (
              <CollectionChart
                series={report.series}
                peak={report.peakBucket}
              />
            ) : (
              <p className="rounded-xl bg-background p-6 text-center text-muted-foreground">
                No hay abonos en este periodo.
              </p>
            )}
          </CardContent>
        </Card>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Portfolio report={report} />
          <Inventory report={report} />
          <TopProducts report={report} />
          <Categories report={report} />
          <ClientRanking report={report} />
        </div>
        <ProReportCard />
      </div>
    </>
  );
}

function ProReportCard() {
  const { data: status } = useQuery(billingQuery);
  if (!status) return null;
  const active = status.plan === "pro";
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold">
            {active
              ? "Cierre del mes y exportación a Excel"
              : "Cierra el mes y descarga tus datos en Excel"}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {active
              ? "Compara meses anteriores y descarga tus apartados y abonos en CSV desde Aparta Pro."
              : "Con Aparta Pro comparas mes contra mes y descargas tus apartados y abonos listos para Excel."}
          </p>
        </div>
        <ButtonLink to="/pro" variant={active ? "secondary" : "default"}>
          {active
            ? "Abrir cierre del mes"
            : status.trialAvailable
              ? `Probar ${PRO_PRICING.trialDays} días gratis`
              : "Ver Aparta Pro"}
        </ButtonLink>
      </CardContent>
    </Card>
  );
}

function Portfolio({ report: { portfolio } }: { report: Report }) {
  if (portfolio.totalPending <= 0 && portfolio.readyCount === 0) return null;
  return (
    <ReportCard title="Pendiente hoy">
      <dl>
        <DetailRow label="Por cobrar">
          {money(portfolio.totalPending)}
        </DetailRow>
        {portfolio.overdueCount > 0 && (
          <DetailRow label="Vencido">
            <span className="text-destructive">
              {money(portfolio.overduePending)}
            </span>
          </DetailRow>
        )}
        {portfolio.readyCount > 0 && (
          <DetailRow label="Para entregar">
            <Link
              to="/apartados"
              search={{ filtro: "Pagados" }}
              className="underline underline-offset-4"
            >
              {reservationsText(portfolio.readyCount)}
            </Link>
          </DetailRow>
        )}
      </dl>
    </ReportCard>
  );
}

function Inventory({ report: { inventory } }: { report: Report }) {
  if (inventory.productCount === 0) return null;
  return (
    <ReportCard title="Productos">
      <dl>
        <DetailRow label="Valor de tus productos">
          {money(inventory.estimatedValue)}
        </DetailRow>
        {inventory.outOfStockCount > 0 && (
          <DetailRow label="Agotados">
            <Link
              to="/productos"
              search={{ disponibilidad: "Agotados" }}
              className="underline underline-offset-4"
            >
              {count(inventory.outOfStockCount)}
            </Link>
          </DetailRow>
        )}
        {inventory.lowStockCount > 0 && (
          <DetailRow label="Por agotarse">
            {count(inventory.lowStockCount)}
          </DetailRow>
        )}
      </dl>
    </ReportCard>
  );
}

function TopProducts({ report: { topProducts } }: { report: Report }) {
  if (topProducts.length === 0) return null;
  return (
    <ReportCard title="Productos más apartados">
      <ul>
        {topProducts.map((product) => (
          <li
            key={product.productId}
            className="flex items-center gap-3 border-t border-border py-3 first:border-t-0"
          >
            <ProductThumb src={product.image} />
            <div className="min-w-0 grow">
              <p className="truncate font-medium">{product.name}</p>
              <p className="text-sm text-muted-foreground">
                {reservationsText(product.reservationsCount)}
              </p>
            </div>
            <p className="font-semibold tabular-nums">
              {money(product.totalSold)}
            </p>
          </li>
        ))}
      </ul>
    </ReportCard>
  );
}

function Categories({ report: { categories } }: { report: Report }) {
  if (categories.length === 0) return null;
  return (
    <ReportCard title="Ventas por categoría">
      <dl>
        {categories.map((item) => (
          <DetailRow key={item.category} label={item.category}>
            {money(item.totalSold)}
          </DetailRow>
        ))}
      </dl>
    </ReportCard>
  );
}

const CLIENT_TAB_LABELS: Record<ClientTab, string> = {
  top: "Más abonan",
  debtors: "Con saldo",
};

function ClientRanking({ report }: { report: Report }) {
  const { clientes: tab = "top" } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (report.topClients.length === 0 && report.topDebtors.length === 0)
    return null;
  const paying = tab === "top";
  const rows: ClientStat[] = paying ? report.topClients : report.topDebtors;
  return (
    <ReportCard title="Clientes">
      <Segmented
        label="Orden de clientes"
        options={CLIENT_TABS}
        labels={CLIENT_TAB_LABELS}
        value={tab}
        onChange={(clientes) =>
          void navigate({
            search: (previous) => ({ ...previous, clientes }),
            replace: true,
            resetScroll: false,
          })
        }
      />
      {rows.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          {paying
            ? "Sin actividad de clientes en este periodo."
            : "Todos tus clientes están al corriente."}
        </p>
      ) : (
        <ul className="mt-2">
          {rows.map((client) => (
            <li
              key={client.key}
              className="border-t border-border first:border-t-0"
            >
              <Link
                to="/clientes/$key"
                params={{ key: client.key }}
                className="flex items-center gap-3 rounded-lg py-3 hover:underline"
              >
                <span className="min-w-0 grow truncate font-medium">
                  {client.name}
                </span>
                <span className="font-semibold tabular-nums">
                  {money(paying ? client.paid : client.pending)}
                </span>
                <ChevronRight
                  size={16}
                  aria-hidden
                  className="shrink-0 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ReportCard>
  );
}
