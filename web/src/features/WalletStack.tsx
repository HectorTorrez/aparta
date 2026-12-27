import { RESERVATION_CARDS } from "@domain/theme";
import { cn } from "cn";

const CARDS = [
  { client: "Lucía Pérez", product: "Sombrero de palma", owed: "$18.00", ratio: 0.4 },
  { client: "Ana Martínez", product: "Aretes de plata", owed: "$12.50", ratio: 0.65 },
  { client: "Sofía Méndez", product: "Bolso de cuero", owed: "$20.00", ratio: 0.7 },
];

export function WalletStack({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative h-73", className)}>
      {CARDS.map((card, index) => (
        <div
          key={card.client}
          className="absolute inset-x-0 h-31 rounded-2xl p-5 text-white shadow-[0_-4px_18px_rgb(0_0_0/0.35)]"
          style={{ top: index * 84, backgroundColor: RESERVATION_CARDS[index] }}
        >
          <div className="flex justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{card.client}</p>
              <p className="truncate text-sm text-white/80">{card.product}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold tabular-nums">{card.owed}</p>
              <p className="text-sm text-white/80">por pagar</p>
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${card.ratio * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
