import { paymentTimeline, type TimelineEvent } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { dateLabel } from "@utils/dates";
import { money } from "@utils/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function eventTitle(event: TimelineEvent) {
  if (event.kind === "created") return "Apartado creado";
  if (event.kind === "delivered") return "Producto entregado";
  if (event.settled) return "Pago final";
  return event.first ? "Anticipo" : "Abono";
}

export function PaymentHistory({ reservation }: { reservation: Reservation }) {
  const events = paymentTimeline(reservation).reverse();
  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          Historial
        </CardTitle>
      </CardHeader>
      <CardContent className="text-[0.9375rem]">
        <ol className="-mt-3">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-b-0 last:pb-0"
            >
              <div>
                <p className="font-medium">{eventTitle(event)}</p>
                <p className="text-sm text-muted-foreground">
                  {event.date ? dateLabel(event.date) : "Sin fecha"}
                </p>
              </div>
              {event.kind === "payment" && (
                <p className="font-semibold tabular-nums">
                  {money(event.amount)}
                </p>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
