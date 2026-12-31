import { AVAILABILITY_FILTERS } from "@domain/products";
import { PRO_FEATURES } from "@domain/plans";
import { REPORT_PERIOD_LABELS, REPORT_PERIODS } from "@domain/reports";
import { RESERVATION_FILTERS } from "@domain/reservations";
import { useSearch } from "@tanstack/react-router";
import { cn } from "cn";
import { Copy, HandCoins, Plus } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { BackLink } from "@/components/BackLink";
import { ButtonLink } from "@/components/ButtonLink";
import {
  DetailRow,
  PageHeader,
  SectionTitle,
} from "@/components/display";
import { FieldFrame } from "@/components/FieldFrame";
import { RowGroup } from "@/components/RowGroup";
import { SearchField } from "@/components/SearchField";
import { Segmented } from "@/components/Segmented";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlanPrice } from "@/features/pro/PlanPrice";
import { CHART_HEIGHT, ReportCard } from "@/features/reports/ReportCard";
import type { FileRoutesById } from "@/routeTree.gen";
import {
  ACCOUNT_FIELDS,
  ACCOUNT_HALF,
  ACCOUNT_LAYOUT,
  ACCOUNT_SESSION,
  BRAND_COLUMNS,
  BRAND_PREVIEW,
  CLIENT_COLUMNS,
  DETAIL_COLUMNS,
  PRODUCT_COLUMNS,
  RESERVATION_COLUMNS,
} from "./sharedClasses";
import { SummaryCardsSkeleton } from "./SummaryCards";

const ignore = () => {};
const indexes = (length: number) => Array.from({ length }, (_, index) => index);

const LINE_WIDTHS = ["w-36", "w-28", "w-44", "w-32"];
const BAR_HEIGHTS = [35, 60, 25, 80, 50, 95, 40, 70, 30, 55];

function Line({ className }: { className?: string }) {
  return (
    <div className="flex h-[1lh] items-center">
      <Skeleton className={cn("h-3.5 max-w-full", className)} />
    </div>
  );
}

function Identity({
  index = 0,
  mediaClass = "rounded-lg",
  detailClass,
}: {
  index?: number;
  mediaClass?: string;
  detailClass?: string;
}) {
  return (
    <div className="flex min-w-0 grow items-center gap-3">
      <Skeleton className={cn("size-11 shrink-0", mediaClass)} />
      <div className="min-w-0 grow">
        <Line className={LINE_WIDTHS[index % LINE_WIDTHS.length]} />
        <div className={cn("text-sm", detailClass)}>
          <Line className="w-24" />
        </div>
      </div>
    </div>
  );
}

function RowsSkeleton({ count }: { count: number }) {
  return (
    <RowGroup>
      {indexes(count).map((index) => (
        <Item key={index} role="listitem" className="flex-nowrap rounded-none">
          <Identity index={index} />
          <Skeleton className="h-9 w-16 shrink-0" />
        </Item>
      ))}
    </RowGroup>
  );
}

type SkeletonColumn = {
  label: string;
  className?: string;
  cell: (index: number) => ReactNode;
};

function TableSkeleton({ columns }: { columns: SkeletonColumn[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/8">
      <Table className="table-fixed">
        <TableHeader>
          <TableRow>
            {columns.map(({ label, className }) => (
              <TableHead key={label} className={className}>
                <span className="text-sm">{label}</span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {indexes(8).map((index) => (
            <TableRow key={index}>
              {columns.map(({ label, className, cell }) => (
                <TableCell key={label} className={className}>
                  {cell(index)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const reservationCell = (index: number) => <Identity index={index} />;
const productCell = (index: number) => (
  <Identity index={index} detailClass="sm:hidden" />
);
const clientCell = (index: number) => (
  <Identity index={index} mediaClass="rounded-full" />
);
const textCell = () => <Line className="w-20" />;
const amountCell = () => <Skeleton className="ml-auto h-3.5 w-16" />;
const actionsCell = () => (
  <Skeleton className="ml-auto h-9 w-9 md:mr-10 md:w-20" />
);

const RESERVATION_TABLE: SkeletonColumn[] = [
  { label: "Cliente", cell: reservationCell },
  { label: "Entrega", className: RESERVATION_COLUMNS.due, cell: textCell },
  { label: "Saldo", className: RESERVATION_COLUMNS.balance, cell: amountCell },
  { label: "", className: RESERVATION_COLUMNS.actions, cell: actionsCell },
];

const PRODUCT_TABLE: SkeletonColumn[] = [
  { label: "Producto", cell: productCell },
  { label: "Categoría", className: PRODUCT_COLUMNS.category, cell: textCell },
  { label: "Disponibles", className: PRODUCT_COLUMNS.stock, cell: textCell },
  { label: "Precio", className: PRODUCT_COLUMNS.price, cell: amountCell },
];

const CLIENT_TABLE: SkeletonColumn[] = [
  { label: "Cliente", cell: clientCell },
  { label: "WhatsApp", className: CLIENT_COLUMNS.phone, cell: textCell },
  { label: "Saldo", className: CLIENT_COLUMNS.owed, cell: amountCell },
];

function SummarySkeleton() {
  return (
    <>
      <PageHeader title="Resumen">
        <Button variant="secondary">
          <HandCoins aria-hidden /> Registrar abono
        </Button>
        <ButtonLink to="/apartados/nuevo">
          <Plus aria-hidden /> Crear apartado
        </ButtonLink>
      </PageHeader>
      <div className="grid gap-8">
        <SummaryCardsSkeleton />
        <div className="grid items-start gap-8 xl:grid-cols-2">
          {indexes(2).map((section) => (
            <section key={section}>
              <SectionTitle className="mb-3 flex h-7 items-center">
                <Skeleton className="h-4.5 w-36" />
              </SectionTitle>
              <RowsSkeleton count={3} />
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

function ReservationsSkeleton() {
  const { q, filtro = "Todos" } = useSearch({
    from: "/_panel/apartados/",
  });
  return (
    <>
      <PageHeader title="Apartados">
        <ButtonLink to="/apartados/nuevo">
          <Plus aria-hidden /> Crear apartado
        </ButtonLink>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchField
          label="Buscar cliente, producto o folio"
          value={q}
          onSearch={ignore}
        />
        <Segmented
          label="Estado"
          options={RESERVATION_FILTERS}
          value={filtro}
          onChange={ignore}
        />
      </div>
      <TableSkeleton columns={RESERVATION_TABLE} />
    </>
  );
}

function ProductsSkeleton() {
  const { q, disponibilidad = "Todos" } = useSearch({
    from: "/_panel/productos/",
  });
  return (
    <>
      <PageHeader title="Productos">
        <ButtonLink to="/productos/nuevo">
          <Plus aria-hidden /> Agregar producto
        </ButtonLink>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchField
          label="Buscar producto o categoría"
          value={q}
          onSearch={ignore}
        />
        <Skeleton className="h-11 w-24" />
        <Segmented
          label="Disponibilidad"
          options={AVAILABILITY_FILTERS}
          value={disponibilidad}
          onChange={ignore}
        />
      </div>
      <TableSkeleton columns={PRODUCT_TABLE} />
    </>
  );
}

function ClientsSkeleton() {
  const { q } = useSearch({ from: "/_panel/clientes/" });
  return (
    <>
      <PageHeader title="Clientes">
        <Button>
          <Plus aria-hidden /> Agregar cliente
        </Button>
      </PageHeader>
      <div className="mb-4 flex">
        <SearchField
          label="Buscar por nombre o teléfono"
          value={q}
          onSearch={ignore}
        />
      </div>
      <TableSkeleton columns={CLIENT_TABLE} />
    </>
  );
}

function BalanceSkeleton({ className }: { className: string }) {
  return (
    <>
      <Skeleton className="h-9 w-56 max-w-full" />
      <div className="mt-1 text-base">
        <Line className="w-36" />
      </div>
      <div className={cn("text-base", className)}>
        <Line className="w-24" />
      </div>
      <Skeleton className="mt-1 h-11 w-52 max-w-full" />
    </>
  );
}

function ActionsSkeleton() {
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <Skeleton className="h-10 w-36" />
      <Skeleton className="h-10 w-60 max-w-full" />
      <Skeleton className="h-10 w-28" />
    </div>
  );
}

function ReservationDetailSkeleton() {
  return (
    <>
      <BackLink to="/apartados">Apartados</BackLink>
      <div className={DETAIL_COLUMNS}>
        <div className="grid gap-6">
          <Card>
            <CardContent>
              <BalanceSkeleton className="mt-8" />
              <Skeleton className="mt-5 h-1.5 w-full rounded-full" />
              <div className="mt-2">
                <Line className="w-40" />
              </div>
              <ActionsSkeleton />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Historial</CardTitle>
            </CardHeader>
            <CardContent className="text-[0.9375rem]">
              <div className="-mt-3">
                {indexes(3).map((index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <Line className="w-28" />
                      <Line className="w-20" />
                    </div>
                    <Skeleton className="h-3.5 w-16" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardContent>
            <Skeleton className="mb-4 aspect-square w-full rounded-xl" />
            <DetailRowsSkeleton labels={["Entrega", "WhatsApp", "Folio"]} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function DetailRowsSkeleton({ labels }: { labels: string[] }) {
  return (
    <dl>
      {labels.map((label) => (
        <DetailRow key={label} label={label}>
          <Skeleton className="inline-block h-3.5 w-24 align-middle" />
        </DetailRow>
      ))}
    </dl>
  );
}

function ClientDetailSkeleton() {
  return (
    <>
      <BackLink to="/clientes">Clientes</BackLink>
      <Card>
        <CardContent>
          <BalanceSkeleton className="mt-6" />
          <div className="mt-2">
            <Line className="w-32" />
          </div>
          <ActionsSkeleton />
        </CardContent>
      </Card>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        {["Apartados", "Abonos"].map((title) => (
          <section key={title}>
            <SectionTitle className="mb-3">{title}</SectionTitle>
            <RowsSkeleton count={3} />
          </section>
        ))}
      </div>
    </>
  );
}

function FieldSkeleton({
  label,
  optional,
  className,
}: {
  label: string;
  optional?: boolean;
  className?: string;
}) {
  return (
    <FieldFrame id="cargando" label={label} optional={optional}>
      <Skeleton className={cn("h-11 w-full", className)} />
    </FieldFrame>
  );
}

function FormPageSkeleton({
  title,
  back,
  submit,
  children,
}: {
  title: string;
  back: ReactNode;
  submit: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl">
      {back}
      <PageHeader title={title} />
      <Card>
        <CardContent className="grid gap-5">
          {children}
          <Button size="lg">{submit}</Button>
        </CardContent>
      </Card>
    </div>
  );
}

function NewReservationSkeleton() {
  return (
    <FormPageSkeleton
      title="Crear apartado"
      back={<BackLink to="/apartados">Apartados</BackLink>}
      submit="Crear apartado"
    >
      <FieldSkeleton label="Producto" className="h-16" />
      <FieldSkeleton label="Nombre del cliente" />
      <FieldSkeleton label="WhatsApp" optional />
      <FieldSkeleton label="Anticipo de hoy" optional />
      <FieldSkeleton label="Fecha de entrega" optional />
    </FormPageSkeleton>
  );
}

function NewProductSkeleton() {
  return (
    <FormPageSkeleton
      title="Agregar producto"
      back={<BackLink to="/productos">Productos</BackLink>}
      submit="Guardar producto"
    >
      <FieldSkeleton label="Fotos" className="size-24 rounded-xl" />
      <FieldSkeleton label="Nombre" />
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldSkeleton label="Precio en dólares" />
        <FieldSkeleton label="Cantidad disponible" />
      </div>
      <FieldSkeleton label="Categoría" optional />
    </FormPageSkeleton>
  );
}

function ReportsSkeleton() {
  const { periodo = "30d" } = useSearch({ from: "/_panel/reportes" });
  return (
    <>
      <PageHeader title="Reportes">
        <Segmented
          label="Periodo"
          options={REPORT_PERIODS}
          value={periodo}
          labels={REPORT_PERIOD_LABELS}
          onChange={ignore}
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
                <Skeleton className="mt-1 h-12 w-44" />
              </div>
              <Button variant="secondary">
                <Copy aria-hidden /> Copiar reporte
              </Button>
            </div>
            <div className="mt-3 mb-6 text-base">
              <Line className="w-64" />
              <Line className="w-52" />
            </div>
            <div className="mb-3 text-base">
              <Line className="w-60" />
            </div>
            <div
              className="flex items-end gap-2 sm:gap-4"
              style={{ height: CHART_HEIGHT }}
            >
              {BAR_HEIGHTS.map((height) => (
                <Skeleton
                  key={height}
                  className="grow rounded-sm"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ReportCard title="Pendiente hoy">
            <DetailRowsSkeleton labels={["Por cobrar"]} />
          </ReportCard>
          <ReportCard title="Productos">
            <DetailRowsSkeleton labels={["Valor de tus productos"]} />
          </ReportCard>
          <ReportCard title="Productos más apartados">
            {indexes(4).map((index) => (
              <div
                key={index}
                className="flex items-center gap-3 border-t border-border py-3 first:border-t-0"
              >
                <Identity index={index} />
                <Skeleton className="h-3.5 w-16 shrink-0" />
              </div>
            ))}
          </ReportCard>
        </div>
      </div>
    </>
  );
}

const PAID_FEATURE_COUNT = PRO_FEATURES.filter(
  (feature) => !feature.freeIncluded,
).length;

function ProSkeleton() {
  return (
    <>
      <PageHeader title="Aparta Pro" />
      <Card>
        <CardContent className="grid gap-8 text-base md:grid-cols-2">
          <div>
            <Skeleton className="h-8 w-48" />
            <div className="mt-2 mb-6">
              <Line className="w-64" />
            </div>
            <div className="grid gap-4">
              {indexes(PAID_FEATURE_COUNT).map((index) => (
                <div key={index} className="flex gap-3">
                  <Skeleton className="mt-0.5 size-5 shrink-0" />
                  <div className="grow">
                    <Line className={LINE_WIDTHS[index % LINE_WIDTHS.length]} />
                    <Line className="w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid content-start gap-3">
            <PlanPrice cycle="annual" onChange={ignore} />
            <Skeleton className="h-10 w-full" />
            <Line className="w-56" />
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function AccountSkeleton() {
  return (
    <div className={ACCOUNT_LAYOUT}>
      <PageHeader title="Cuenta" />
      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className={ACCOUNT_FIELDS}>
            <FieldSkeleton label="Negocio" />
            <FieldSkeleton label="Tu nombre" />
          </div>
          <div className="grid lg:justify-start">
            <Button size="lg">Guardar cambios</Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Marca en tus enlaces</CardTitle>
          <div className="text-base">
            <Line className="w-64" />
          </div>
        </CardHeader>
        <CardContent className={cn("text-base", BRAND_COLUMNS)}>
          <div className="grid content-start gap-5">
            <Skeleton className="h-10 w-28" />
            <div className="grid gap-2">
              <Line className="w-12" />
              <Skeleton className="h-10 w-72 max-w-full rounded-full" />
            </div>
            <FieldSkeleton
              label="Mensaje para tu cliente"
              optional
              className="h-24"
            />
            <Button className="lg:justify-self-start">Guardar marca</Button>
          </div>
          <div className={BRAND_PREVIEW}>
            <Skeleton className="h-72 w-full max-w-90 rounded-3xl" />
          </div>
        </CardContent>
      </Card>
      <Card className={ACCOUNT_HALF}>
        <CardHeader>
          <CardTitle>Suscripción</CardTitle>
          <CardAction>
            <Skeleton className="h-6 w-16 rounded-full" />
          </CardAction>
        </CardHeader>
        <CardContent>
          <Button variant="secondary">Ver Aparta Pro</Button>
        </CardContent>
      </Card>
      <Card className={ACCOUNT_HALF}>
        <CardHeader>
          <CardTitle>Apariencia</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-11 w-64 max-w-full rounded-xl" />
        </CardContent>
      </Card>
      <Card className={ACCOUNT_SESSION}>
        <CardHeader className="lg:grow">
          <CardTitle>Sesión</CardTitle>
          <div className="text-base">
            <Line className="w-48" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-between gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-36" />
        </CardContent>
      </Card>
    </div>
  );
}

type PanelPageId = Extract<keyof FileRoutesById, `/_panel/${string}`>;

const PAGE_SKELETONS: Record<PanelPageId, ComponentType> = {
  "/_panel/resumen": SummarySkeleton,
  "/_panel/apartados/": ReservationsSkeleton,
  "/_panel/apartados/$id": ReservationDetailSkeleton,
  "/_panel/apartados/nuevo": NewReservationSkeleton,
  "/_panel/productos/": ProductsSkeleton,
  "/_panel/productos/nuevo": NewProductSkeleton,
  "/_panel/clientes/": ClientsSkeleton,
  "/_panel/clientes/$key": ClientDetailSkeleton,
  "/_panel/reportes": ReportsSkeleton,
  "/_panel/pro": ProSkeleton,
  "/_panel/cuenta": AccountSkeleton,
};

const isPanelPage = (id: string | undefined): id is PanelPageId =>
  id !== undefined && id in PAGE_SKELETONS;

export const pageSkeletonFor = (id: string | undefined) =>
  isPanelPage(id) ? PAGE_SKELETONS[id] : undefined;
