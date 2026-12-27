import { initials, money } from "@utils/format";
import { cn } from "cn";
import {
  BarChart3,
  LayoutDashboard,
  ReceiptText,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { MoneyAmount, Wordmark } from "@/components/display";
import { RowGroup } from "@/components/RowGroup";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { useReveal } from "@/hooks/useReveal";
import { useTweenedNumber } from "@/hooks/useTweenedNumber";
import {
  PANEL_OVERDUE,
  PANEL_READY,
  PANEL_TOTAL,
  PANEL_WEEKS,
} from "./content";

const MENU = [
  { label: "Resumen", icon: LayoutDashboard },
  { label: "Apartados", icon: ReceiptText },
  { label: "Productos", icon: ShoppingBag },
  { label: "Clientes", icon: UsersRound },
  { label: "Reportes", icon: BarChart3 },
];

function Rows({
  title,
  rows,
  alert,
  action,
}: {
  title: string;
  rows: { client: string; detail: string }[];
  alert?: boolean;
  action: ReactNode;
}) {
  return (
    <div>
      <p className="mb-2.5 font-bold tracking-tight">{title}</p>
      <RowGroup>
        {rows.map((row) => (
          <Item key={row.client} className="flex-nowrap rounded-none">
            <ItemMedia>
              <Avatar>
                <AvatarFallback className="font-bold text-foreground">
                  {initials(row.client)}
                </AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0">
              <ItemTitle className="block max-w-full truncate">
                {row.client}
              </ItemTitle>
              <ItemDescription className={cn(alert && "text-destructive")}>
                {row.detail}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Badge variant="secondary">{action}</Badge>
            </ItemActions>
          </Item>
        ))}
      </RowGroup>
    </div>
  );
}

export function PanelPreview() {
  const { ref, state } = useReveal<HTMLElement>(0.35);
  const total = useTweenedNumber(state === "waiting" ? 0 : PANEL_TOTAL, 1100);
  return (
    <figure
      ref={ref}
      data-reveal={state}
      aria-label={`Ejemplo del resumen: ${money(PANEL_TOTAL)} por cobrar, dos apartados para entregar y dos cobros vencidos`}
      className="group/reveal overflow-hidden rounded-2xl bg-background shadow-[0_30px_70px_-30px_rgb(0_0_0/0.45)] ring-1 ring-foreground/10"
    >
      <div aria-hidden className="flex">
        <div className="hidden w-52 shrink-0 border-r bg-sidebar p-3 lg:block">
          <Wordmark className="block px-3 pt-2 pb-5" />
          {MENU.map(({ label, icon: Icon }, index) => (
            <p
              key={label}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground",
                index === 0 && "bg-muted font-semibold text-foreground",
              )}
            >
              <Icon size={18} /> {label}
            </p>
          ))}
        </div>
        <div className="grid min-w-0 grow gap-6 p-4 sm:p-8">
          <div className="dark grid gap-6 rounded-xl bg-[#17171a] p-6 text-foreground sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="font-medium text-muted-foreground">Por cobrar</p>
              <MoneyAmount value={total} className="text-5xl" />
              <p className="mt-2 text-sm font-medium text-success">
                Hoy cobraste $45.00
              </p>
            </div>
            <div className="flex h-24 items-end gap-3">
              {PANEL_WEEKS.map((week, index) => (
                <div key={week.label} className="grid gap-1.5">
                  <div className="flex h-18 items-end">
                    <div
                      className="w-10 origin-bottom rounded-md bg-white/85 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[reveal=playing]/reveal:transition-transform group-data-[reveal=playing]/reveal:duration-900 group-data-[reveal=waiting]/reveal:scale-y-0"
                      style={{
                        height: `${week.ratio * 100}%`,
                        transitionDelay: `${200 + index * 90}ms`,
                      }}
                    />
                  </div>
                  <span className="text-center text-xs text-muted-foreground">
                    {week.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <Rows title="Para entregar" rows={PANEL_READY} action="Entregar" />
            <Rows
              title="Cobros vencidos"
              rows={PANEL_OVERDUE}
              action="Recordar"
              alert
            />
          </div>
        </div>
      </div>
    </figure>
  );
}
