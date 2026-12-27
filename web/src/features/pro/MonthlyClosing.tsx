import { buildMonthlyClosing, monthOf, oldestClosingMonth, paymentsCsv, reservationsCsv, shiftMonth, type MonthTotals } from "@domain/monthlyClosing";
import { today } from "@utils/dates";
import { count, money } from "@utils/format";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, MoneyAmount } from "@/components/ui";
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
          className="px-3"
          disabled={month <= oldestClosingMonth(day)}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft size={18} />
        </Button>
        <p aria-live="polite" className="min-w-40 text-center font-semibold">
          {closing.label}
        </p>
        <Button
          variant="secondary"
          aria-label="Mes siguiente"
          className="px-3"
          disabled={month >= currentMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight size={18} />
        </Button>
      </div>
      <div>
        <p className="text-ink-soft">Cobrado</p>
        <MoneyAmount value={closing.current.collected} className="text-4xl" />
      </div>
      <table className="w-full text-right tabular-nums">
        <thead>
          <tr className="text-sm text-ink-soft">
            <td />
            <th scope="col" className="pb-2 font-medium">
              {closing.label}
            </th>
            <th scope="col" className="pb-2 pl-3 font-medium">
              {closing.previousLabel}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-line">
            <th scope="row" className="py-3 text-left font-normal">
              Cobrado
            </th>
            <td className="font-semibold">{money(closing.current.collected)}</td>
            <td className="pl-3 text-ink-soft">
              {money(closing.previous.collected)}
            </td>
          </tr>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-t border-line">
              <th scope="row" className="py-3 text-left font-normal">
                {row.label}
              </th>
              <td className="font-semibold">{row.value(closing.current)}</td>
              <td className="pl-3 text-ink-soft">{row.value(closing.previous)}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
          <Download size={18} aria-hidden /> Abonos del mes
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
          <Download size={18} aria-hidden /> Todos los apartados
        </Button>
      </div>
    </div>
  );
}
