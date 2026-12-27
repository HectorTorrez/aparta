import type { Overview } from "@domain/overview";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { ReactNode } from "react";
import { MoneyAmount } from "@/components/display";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARD_LINK =
  "group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

const reservationCount = (count: number) =>
  count === 1 ? "1 apartado" : `${count} apartados`;

function SummaryGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {children}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  detail,
  alert,
}: {
  label: string;
  value: ReactNode;
  detail: ReactNode;
  alert?: boolean;
}) {
  return (
    <Card className="h-full transition-colors [--card-spacing:--spacing(4)] group-hover:bg-muted sm:[--card-spacing:--spacing(5)]">
      <CardContent>
        <p className="font-medium text-muted-foreground">{label}</p>
        <div
          className={cn(
            "mt-1 text-xl font-bold tracking-tight break-words tabular-nums sm:text-2xl",
            alert && "text-destructive",
          )}
        >
          {value}
        </div>
        <div className="mt-1 text-muted-foreground">{detail}</div>
      </CardContent>
    </Card>
  );
}

export function SummaryCards({ overview }: { overview: Overview }) {
  const { pending, activeCount, todayCollected, overdue, overdueAmount, ready } =
    overview;
  return (
    <SummaryGrid>
      <Link
        to="/apartados"
        search={{ filtro: "En curso" }}
        className={CARD_LINK}
      >
        <SummaryCard
          label="Por cobrar"
          value={<MoneyAmount value={pending} />}
          detail={reservationCount(activeCount)}
        />
      </Link>
      <Link
        to="/apartados"
        search={{ filtro: "En curso" }}
        className={CARD_LINK}
      >
        <SummaryCard
          label="Vencido"
          value={<MoneyAmount value={overdueAmount} />}
          detail={reservationCount(overdue.length)}
          alert={overdue.length > 0}
        />
      </Link>
      <Link to="/reportes" className={CARD_LINK}>
        <SummaryCard
          label="Cobrado hoy"
          value={<MoneyAmount value={todayCollected} />}
          detail="Ver reportes"
        />
      </Link>
      <Link
        to="/apartados"
        search={{ filtro: "Pagados" }}
        className={CARD_LINK}
      >
        <SummaryCard
          label="Para entregar"
          value={ready.length}
          detail={ready.length === 1 ? "Ya pagado" : "Ya pagados"}
        />
      </Link>
    </SummaryGrid>
  );
}

const CARD_LABELS = ["Por cobrar", "Vencido", "Cobrado hoy", "Para entregar"];

export function SummaryCardsSkeleton() {
  return (
    <SummaryGrid>
      {CARD_LABELS.map((label) => (
        <SummaryCard
          key={label}
          label={label}
          value={
            <div className="flex h-[1lh] items-center">
              <Skeleton className="h-6 w-28 max-w-full" />
            </div>
          }
          detail={
            <div className="flex h-[1lh] items-center">
              <Skeleton className="h-3.5 w-20 max-w-full" />
            </div>
          }
        />
      ))}
    </SummaryGrid>
  );
}
