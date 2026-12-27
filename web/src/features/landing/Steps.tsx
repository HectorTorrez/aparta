import { Check } from "lucide-react";
import { cn } from "cn";
import type { ReactNode } from "react";
import { useReveal } from "@/hooks/useReveal";
import { Badge } from "@/components/ui/badge";

const SHELF = [
  { name: "Reloj clásico", stock: "Pieza única", price: "$80.00" },
  { name: "Aretes de plata", stock: "6 disponibles", price: "$25.00" },
  { name: "Bolso de cuero", stock: "3 disponibles", price: "$65.00" },
];

function Shelf() {
  return (
    <div className="w-full max-w-60">
      {SHELF.map((product) => (
        <div
          key={product.name}
          className="flex items-center justify-between gap-3 border-b py-2.5 text-[0.9375rem] last:border-b-0"
        >
          <div className="min-w-0">
            <p className="truncate font-semibold">{product.name}</p>
            <p className="text-sm text-muted-foreground">{product.stock}</p>
          </div>
          <p className="tabular-nums">{product.price}</p>
        </div>
      ))}
    </div>
  );
}

function DepositForm() {
  return (
    <div className="w-full max-w-60">
      <p className="text-sm font-semibold">Anticipo de hoy</p>
      <p className="mt-2 rounded-lg border border-input bg-card px-3.5 py-2.5 font-medium tabular-nums">
        <span className="inline-block delay-700 group-data-[reveal=playing]/reveal:transition-opacity group-data-[reveal=playing]/reveal:duration-500 group-data-[reveal=waiting]/reveal:opacity-0">
          20.00
        </span>
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Restan $60.00 después del anticipo.
      </p>
      <div className="mt-3 flex gap-1.5">
        <Badge className="delay-600 group-data-[reveal=playing]/reveal:transition-colors group-data-[reveal=playing]/reveal:duration-400 group-data-[reveal=waiting]/reveal:bg-secondary group-data-[reveal=waiting]/reveal:text-secondary-foreground">
          25%
        </Badge>
        <Badge variant="secondary">50%</Badge>
        <Badge variant="secondary">Pago total</Badge>
      </div>
    </div>
  );
}

const ENTER =
  "group-data-[reveal=playing]/reveal:transition-[opacity,translate] group-data-[reveal=playing]/reveal:duration-500 group-data-[reveal=waiting]/reveal:translate-y-2 group-data-[reveal=waiting]/reveal:opacity-0";

const LEDGER = [
  { label: "Anticipo", amount: "$20.00" },
  { label: "Abono", amount: "$25.00" },
  { label: "Pago final", amount: "$35.00" },
];

function Ledger() {
  return (
    <div className="w-full max-w-60">
      {LEDGER.map((row, index) => (
        <p
          key={row.label}
          className={cn(
            "flex justify-between border-b py-2.5 text-[0.9375rem] tabular-nums ease-out",
            ENTER,
          )}
          style={{ transitionDelay: `${700 + index * 220}ms` }}
        >
          {row.label} <span className="font-semibold">{row.amount}</span>
        </p>
      ))}
      <p
        className={cn(
          "mt-3.5 flex items-center gap-2 font-semibold text-success",
          ENTER,
        )}
        style={{ transitionDelay: "1450ms" }}
      >
        <Check size={18} /> Listo para entregar
      </p>
    </div>
  );
}

const STEPS: { title: string; body: string; visual: ReactNode }[] = [
  {
    title: "Agrega tus productos",
    body: "Ponles foto, precio y cuántos tienes.",
    visual: <Shelf />,
  },
  {
    title: "Aparta uno a tu cliente",
    body: "Anota el anticipo y la fecha de entrega. Aparta descuenta la unidad.",
    visual: <DepositForm />,
  },
  {
    title: "Registra cada abono",
    body: "El saldo se actualiza y tu cliente lo consulta desde un enlace.",
    visual: <Ledger />,
  },
];

function StepVisual({ children }: { children: ReactNode }) {
  const { ref, state } = useReveal<HTMLDivElement>(0.7);
  return (
    <div
      ref={ref}
      aria-hidden
      data-reveal={state}
      className="group/reveal grid h-64 place-items-center rounded-2xl bg-card p-6 ring-1 ring-foreground/8"
    >
      {children}
    </div>
  );
}

export function Steps() {
  return (
    <ol className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-3">
      {STEPS.map((step, index) => (
        <li key={step.title}>
          <StepVisual>{step.visual}</StepVisual>
          <h3 className="mt-5 text-xl font-bold tracking-tight">
            {index + 1}. {step.title}
          </h3>
          <p className="mt-1.5 text-muted-foreground">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
