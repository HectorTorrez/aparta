import { useHotkey } from "@tanstack/react-hotkeys";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { BarChart3, CircleUserRound, Gem, LayoutDashboard, Plus, ReceiptText, ShoppingBag, UsersRound } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { SyncStatus } from "@/features/SyncStatus";
import { useProfile } from "@/queries/profile";

const MAIN_LINKS = [
  { link: linkOptions({ to: "/resumen" }), label: "Resumen", icon: LayoutDashboard },
  { link: linkOptions({ to: "/apartados" }), label: "Apartados", icon: ReceiptText },
  { link: linkOptions({ to: "/productos" }), label: "Productos", icon: ShoppingBag },
  { link: linkOptions({ to: "/clientes" }), label: "Clientes", icon: UsersRound },
  { link: linkOptions({ to: "/reportes" }), label: "Reportes", icon: BarChart3 },
];

const ACCOUNT_LINKS = [
  { link: linkOptions({ to: "/pro" }), label: "Aparta Pro", icon: Gem },
  { link: linkOptions({ to: "/cuenta" }), label: "Cuenta", icon: CircleUserRound },
];

const SIDE_LINK =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-ink-soft hover:bg-wash hover:text-ink aria-[current=page]:bg-wash aria-[current=page]:font-semibold aria-[current=page]:text-ink";

const BOTTOM_LINK =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium text-ink-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink";

function SideLinks({ links }: { links: typeof MAIN_LINKS | typeof ACCOUNT_LINKS }) {
  return links.map(({ link, label, icon: Icon }) => (
    <Link key={label} {...link} className={SIDE_LINK}>
      <Icon size={20} aria-hidden />
      {label}
    </Link>
  ));
}

export function Sidebar() {
  const { name } = useProfile();
  const navigate = useNavigate();
  useHotkey("N", () => void navigate({ to: "/apartados/nuevo" }));
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line p-4 lg:flex">
      <div className="px-3 pt-2">
        <p className="text-2xl font-bold tracking-tighter">aparta</p>
        <p className="truncate text-sm text-ink-soft">{name}</p>
        <SyncStatus className="mt-1" />
      </div>
      <ButtonLink to="/apartados/nuevo" aria-keyshortcuts="N">
        <Plus size={18} aria-hidden /> Nuevo apartado
      </ButtonLink>
      <nav aria-label="Principal" className="grid gap-1">
        <SideLinks links={MAIN_LINKS} />
      </nav>
      <nav aria-label="Cuenta" className="mt-auto grid gap-1">
        <SideLinks links={ACCOUNT_LINKS} />
      </nav>
    </aside>
  );
}

export function MobileHeader() {
  const { name } = useProfile();
  return (
    <header className="flex items-center gap-1 px-4 pt-3 lg:hidden">
      <div className="mr-auto min-w-0">
        <p className="truncate font-bold">{name}</p>
        <SyncStatus />
      </div>
      {ACCOUNT_LINKS.map(({ link, label, icon: Icon }) => (
        <Link
          key={label}
          {...link}
          aria-label={label}
          className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-wash"
        >
          <Icon size={22} aria-hidden />
        </Link>
      ))}
    </header>
  );
}

export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {MAIN_LINKS.map(({ link, label, icon: Icon }) => (
        <Link key={label} {...link} className={BOTTOM_LINK}>
          <Icon size={22} aria-hidden />
          <span className="max-w-full truncate">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
