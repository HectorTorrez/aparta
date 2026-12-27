import { Check, Footprints, Gem, Shirt, Watch } from "lucide-react";
import { cn } from "cn";
import type { ReactNode } from "react";
import { useReveal } from "@/hooks/useReveal";
import { Badge } from "@/components/ui/badge";

function Shelf() {
  const tile =
    "grid size-20 place-items-center rounded-xl bg-muted text-muted-foreground";
  return (
    <div className="grid grid-cols-2 gap-3">
      <span className={tile}>
        <Shirt size={28} />
      </span>
      <span
        className={cn(
          "grid size-20 translate-x-2 -translate-y-3 rotate-3 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xl delay-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "group-data-[reveal=playing]/reveal:transition-all group-data-[reveal=playing]/reveal:duration-700",
          "group-data-[reveal=waiting]/reveal:translate-0 group-data-[reveal=waiting]/reveal:rotate-0 group-data-[reveal=waiting]/reveal:bg-muted group-data-[reveal=waiting]/reveal:text-muted-foreground group-data-[reveal=waiting]/reveal:shadow-none",
        )}
      >
        <Watch size={28} />
      </span>
      <span className={tile}>
        <Gem size={28} />
      </span>
      <span className={tile}>
        <Footprints size={28} />
      </span>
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
