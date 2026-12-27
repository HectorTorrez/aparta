import { buildMonthlyClosing, monthOf, oldestClosingMonth, paymentsCsv, reservationsCsv, shiftMonth, type MonthTotals } from "@domain/monthlyClosing";
import { today } from "@utils/dates";
import { count, money } from "@utils/format";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { MoneyAmount } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadCsv } from "@/lib/browser";
import { useProductIndex } from "@/queries/products";
import { useReservations } from "@/queries/reservations";

const ROWS: { label: string; value: (totals: MonthTotals) => string }[] = [
  { label: "Abonos", value: (totals) => count(totals.paymentCount) },
  { label: "Apartados nuevos", value: (totals) => count(totals.reservationCount) },
  { label: "Total apartado", value: (totals) => money(totals.reservedTotal) },
  { label: "Entregas", value: (totals) => count(totals.deliveredCount) },
];

export function MonthlyClosing() {
  const reservations = useReservations();
  const products = useProductIndex();
  const day = today();
  const currentMonth = monthOf(day);
  const [month, setMonth] = useState(currentMonth);
  const closing = useMemo(
    () => buildMonthlyClosing(reservations, month),
    [reservations, month],
  );
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          aria-label="Mes anterior"
          size="icon"
          disabled={month <= oldestClosingMonth(day)}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft />
        </Button>
        <p aria-live="polite" className="min-w-40 text-center font-semibold">
          {closing.label}
        </p>
        <Button
          variant="secondary"
          aria-label="Mes siguiente"
          size="icon"
          disabled={month >= currentMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div>
        <p className="text-muted-foreground">Cobrado</p>
        <MoneyAmount value={closing.current.collected} className="text-4xl" />
      </div>
      <Table className="text-right tabular-nums">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableCell />
            <TableHead scope="col" className="text-right">
              {closing.label}
            </TableHead>
            <TableHead scope="col" className="pr-0 text-right">
              {closing.previousLabel}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row" className="pl-0 font-normal text-foreground">
              Cobrado
            </TableHead>
            <TableCell className="font-semibold">{money(closing.current.collected)}</TableCell>
            <TableCell className="pr-0 text-muted-foreground">
              {money(closing.previous.collected)}
            </TableCell>
          </TableRow>
          {ROWS.map((row) => (
            <TableRow key={row.label}>
              <TableHead scope="row" className="pl-0 font-normal text-foreground">
                {row.label}
              </TableHead>
              <TableCell className="font-semibold">{row.value(closing.current)}</TableCell>
              <TableCell className="pr-0 text-muted-foreground">{row.value(closing.previous)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={closing.current.paymentCount === 0}
          onClick={() =>
            downloadCsv(
              `abonos-${month}.csv`,
              paymentsCsv(reservations, products, month),
            )
          }
        >
          <Download aria-hidden /> Abonos del mes
        </Button>
        <Button
          variant="secondary"
          disabled={reservations.length === 0}
          onClick={() =>
            downloadCsv(
              `apartados-${day}.csv`,
              reservationsCsv(reservations, products),
            )
          }
        >
          <Download aria-hidden /> Todos los apartados
        </Button>
      </div>
    </div>
  );
}
