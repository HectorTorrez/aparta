import { formatForDisplay, useHotkey } from "@tanstack/react-hotkeys";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronsUpDown, Gem, Plus, Search } from "lucide-react";
import { ButtonLink } from "@/components/ButtonLink";
import { Wordmark } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { SyncStatus } from "@/features/SyncStatus";
import { useProfile } from "@/queries/profile";
import { AccountMenu, StoreAvatar } from "./AccountMenu";
import { MAIN_LINKS } from "./links";
import { usePanelActions } from "./panelActions";

const SIDE_LINK =
  "aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground";

const BOTTOM_LINK =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground";

export function PanelSidebar() {
  const { name } = useProfile();
  const navigate = useNavigate();
  const { open } = usePanelActions();
  useHotkey("N", () => void navigate({ to: "/apartados/nuevo" }));
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3 px-2 pt-4">
        <div className="flex items-start justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <div className="min-w-0 pl-3 text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
            <Wordmark />
            <SyncStatus />
          </div>
          <SidebarTrigger />
        </div>
        <ButtonLink
          to="/apartados/nuevo"
          variant="secondary"
          aria-label="Crear apartado"
          aria-keyshortcuts="N"
          className="group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:px-0"
        >
          <Plus aria-hidden />
          <span className="group-data-[collapsible=icon]:hidden">
            Crear apartado
          </span>
        </ButtonLink>
        <Button
          variant="outline"
          aria-label="Buscar"
          aria-keyshortcuts="Meta+K Control+K"
          onClick={() => open({ kind: "search" })}
          className="justify-start px-3 font-medium text-muted-foreground group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Search aria-hidden />
          <span className="group-data-[collapsible=icon]:hidden">Buscar</span>
          <Kbd className="ml-auto group-data-[collapsible=icon]:hidden">
            {formatForDisplay("Mod+K")}
          </Kbd>
        </Button>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <nav aria-label="Principal">
            <SidebarMenu>
              {MAIN_LINKS.map(({ link, label, icon: Icon }) => (
                <SidebarMenuItem key={label}>
                  <SidebarMenuButton
                    asChild
                    tooltip={label}
                    className={SIDE_LINK}
                  >
                    <Link {...link}>
                      <Icon aria-hidden />
                      <span className="group-data-[collapsible=icon]:sr-only">
                        {label}
                      </span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Aparta Pro"
              className={SIDE_LINK}
            >
              <Link to="/pro">
                <Gem aria-hidden />
                <span className="group-data-[collapsible=icon]:sr-only">
                  Aparta Pro
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <AccountMenu side="top">
              <SidebarMenuButton
                aria-label="Menú de la cuenta"
                className="h-14 px-2"
              >
                <StoreAvatar />
                <span className="min-w-0 grow truncate font-semibold text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
                  {name}
                </span>
                <ChevronsUpDown
                  aria-hidden
                  className="text-muted-foreground group-data-[collapsible=icon]:hidden"
                />
              </SidebarMenuButton>
            </AccountMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function MobileHeader() {
  const { name } = useProfile();
  const { open } = usePanelActions();
  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center gap-1 bg-background/95 px-4 py-1.5 backdrop-blur-sm lg:hidden">
      <div className="mr-auto min-w-0">
        <p className="truncate font-bold">{name}</p>
        <SyncStatus className="min-h-0" />
      </div>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Buscar"
        onClick={() => open({ kind: "search" })}
      >
        <Search aria-hidden className="size-5" />
      </Button>
      <AccountMenu align="end">
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Menú de la cuenta"
          className="rounded-full"
        >
          <StoreAvatar />
        </Button>
      </AccountMenu>
    </header>
  );
}

export function BottomNav() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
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
