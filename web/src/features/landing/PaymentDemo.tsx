import {
  balance,
  createPayment,
  paid,
  paymentTimeline,
  progress,
} from "@domain/reservations";
import { buildWhatsAppReminder } from "@domain/whatsapp";
import { dateLabel } from "@utils/dates";
import { money } from "@utils/format";
import { quickPaymentAmounts } from "@utils/numbers";
import { Check, RotateCcw, ShoppingBag } from "lucide-react";
import { cn } from "cn";
import { useState } from "react";
import { MoneyAmount, ProgressBar } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTweenedNumber } from "@/hooks/useTweenedNumber";
import { DEMO_PRODUCT, DEMO_RESERVATION, DEMO_STORE } from "./content";

const VISIBLE_PAYMENTS = 3;
const DEMO_YEAR = 2026;

export function PaymentDemo() {
  const [reservation, setReservation] = useState(DEMO_RESERVATION);
  const [touched, setTouched] = useState(false);
  const remaining = balance(reservation);
  const shownRemaining = useTweenedNumber(remaining);
  const settled = remaining === 0;
  const payments = paymentTimeline(reservation)
    .filter((event) => event.kind === "payment")
    .reverse()
    .slice(0, VISIBLE_PAYMENTS);
  const pay = (amount: number) => {
    setTouched(true);
    setReservation((current) => ({
      ...current,
      payments: [
        ...current.payments,
        createPayment(amount, "", current.payments.length),
      ],
    }));
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <section
        aria-label="Prueba cómo se registra un abono"
        className="light relative animate-in rounded-3xl duration-800 ease-[cubic-bezier(0.16,1,0.3,1)] fill-mode-both fade-in-0 slide-in-from-bottom-16 motion-reduce:animate-none bg-card p-5 text-card-foreground shadow-[0_24px_60px_-12px_rgb(0_0_0/0.7)] sm:p-6"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted">
            <ShoppingBag aria-hidden size={22} />
          </span>
          <div className="min-w-0 grow">
            <p className="truncate font-bold">{reservation.client}</p>
            <p className="truncate text-sm text-muted-foreground">
              {DEMO_PRODUCT.name}
            </p>
          </div>
          {settled ? (
            <Badge className="bg-success text-white">
              <Check aria-hidden /> Pagado
            </Badge>
          ) : (
            <Badge variant="secondary">En curso</Badge>
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          Resta {money(remaining)}
        </p>
        <div>
          <div aria-hidden>
            <p className="mt-5 text-sm text-muted-foreground">Resta</p>
            <MoneyAmount value={shownRemaining} className="text-5xl" />
          </div>
          <ProgressBar
            ratio={progress(reservation)}
            className="mt-4 h-2 [&>[data-slot=progress-indicator]]:bg-success"
          />
          <p className="mt-2 text-sm text-muted-foreground tabular-nums">
            Pagado {money(paid(reservation))} de {money(reservation.total)}
          </p>
        </div>
        <ul className="mt-4 h-33 overflow-hidden border-t">
          {payments.map((payment) => (
            <li
              key={payment.id}
              className="flex h-11 animate-in items-center justify-between border-b text-[0.9375rem] duration-300 fade-in-0 slide-in-from-top-2 last:border-b-0"
            >
              <span>
                {payment.settled
                  ? "Pago final"
                  : payment.first
                    ? "Anticipo"
                    : "Abono"}
                <span className="ml-2 text-sm text-muted-foreground">
                  {payment.date ? dateLabel(payment.date, DEMO_YEAR) : "Hoy"}
                </span>
              </span>
              <span className="font-semibold tabular-nums">
                {money(payment.amount)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          {settled ? (
            <Button
              variant="secondary"
              className="grow"
              onClick={() => setReservation(DEMO_RESERVATION)}
            >
              <RotateCcw aria-hidden /> Empezar de nuevo
            </Button>
          ) : (
            <>
              {quickPaymentAmounts(remaining)
                .slice(0, 2)
                .map((amount) => (
                  <Button
                    key={amount}
                    variant="secondary"
                    aria-label={`Abonar ${money(amount)}`}
                    onClick={() => pay(amount)}
                  >
                    + {money(amount)}
                  </Button>
                ))}
              <Button className="grow" onClick={() => pay(remaining)}>
                Liquidar
              </Button>
            </>
          )}
        </div>
      </section>
      <figure className="mt-4 ml-auto max-w-[88%]">
        <figcaption className="mb-1.5 text-right text-sm text-white/65">
          Mensaje para {reservation.client}
        </figcaption>
        <p
          key={reservation.payments.length}
          className={cn(
            "min-h-28 origin-top-right animate-in rounded-2xl rounded-tr-sm bg-[#144d37] px-4 py-3 text-[0.9375rem] leading-snug text-white duration-500 ease-[cubic-bezier(0.34,1.4,0.64,1)] fill-mode-both fade-in-0 zoom-in-90 motion-reduce:animate-none",
            touched ? "delay-150" : "delay-700",
          )}
        >
          {buildWhatsAppReminder(DEMO_STORE, reservation, DEMO_PRODUCT)}
        </p>
      </figure>
    </div>
  );
}
