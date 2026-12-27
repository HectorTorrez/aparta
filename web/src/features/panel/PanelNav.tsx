import { formatForDisplay, useHotkey } from "@tanstack/react-hotkeys";
import { Link, useNavigate } from "@tanstack/react-router";
import { cn } from "cn";
import { ChevronsUpDown, Gem, Plus, Search } from "lucide-react";
import type { ReactNode } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { SyncStatus } from "@/features/SyncStatus";
import { useProfile } from "@/queries/profile";
import { AccountMenu, StoreAvatar } from "./AccountMenu";
import { MAIN_LINKS } from "./links";
import { usePanelActions } from "./panelActions";

const SIDE_LINK =
  "aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground";

const BOTTOM_LINK =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground";

const ACCOUNT_NAME =
  "min-w-0 grow group-data-[collapsible=icon]:hidden";

export function PanelSidebar() {
  const { name } = useProfile();
  const navigate = useNavigate();
  const { open } = usePanelActions();
  useHotkey("N", () => void navigate({ to: "/apartados/nuevo" }));
  return (
    <SidebarFrame
      status={<SyncStatus />}
      shortcut={formatForDisplay("Mod+K")}
      onSearch={() => open({ kind: "search" })}
      account={
        <AccountMenu side="top">
          <SidebarMenuButton
            aria-label={`${name}, menú de la cuenta`}
            className="h-14 px-2"
          >
            <StoreAvatar />
            <span
              className={cn(
                ACCOUNT_NAME,
                "truncate font-semibold text-sidebar-accent-foreground",
              )}
            >
              {name}
            </span>
            <ChevronsUpDown
              aria-hidden
              className="text-muted-foreground group-data-[collapsible=icon]:hidden"
            />
          </SidebarMenuButton>
        </AccountMenu>
      }
    />
  );
}

export function PanelSidebarSkeleton() {
  return (
    <SidebarFrame
      status={<div className="min-h-6" />}
      account={
        <div className="flex h-14 items-center gap-3 px-2 group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className={ACCOUNT_NAME}>
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
      }
    />
  );
}

function SidebarFrame({
  status,
  shortcut,
  onSearch,
  account,
}: {
  status: ReactNode;
  shortcut?: string;
  onSearch?: () => void;
  account: ReactNode;
}) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3 px-2 pt-4">
        <div className="flex items-start justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <div className="min-w-0 pl-3 text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
            <Wordmark />
            {status}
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
          aria-keyshortcuts="Meta+K Control+K"
          aria-disabled={!onSearch}
          onClick={onSearch}
          className="justify-start px-3 font-medium text-muted-foreground group-data-[collapsible=icon]:size-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Search aria-hidden />
          <span className="group-data-[collapsible=icon]:sr-only">Buscar</span>
          {shortcut && (
            <Kbd
              aria-hidden
              className="ml-auto group-data-[collapsible=icon]:hidden"
            >
              {shortcut}
            </Kbd>
          )}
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
          <SidebarMenuItem>{account}</SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function MobileHeader() {
  const { name } = useProfile();
  const { open } = usePanelActions();
  return (
    <MobileHeaderFrame
      identity={
        <>
          <p className="truncate font-bold">{name}</p>
          <SyncStatus className="min-h-0" />
        </>
      }
      onSearch={() => open({ kind: "search" })}
      account={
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
      }
    />
  );
}

export function MobileHeaderSkeleton() {
  return (
    <MobileHeaderFrame
      identity={<Skeleton className="h-4 w-32" />}
      account={
        <div className="grid size-11 place-items-center">
          <Skeleton className="size-9 rounded-full" />
        </div>
      }
    />
  );
}

function MobileHeaderFrame({
  identity,
  onSearch,
  account,
}: {
  identity: ReactNode;
  onSearch?: () => void;
  account: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center gap-1 bg-background/95 px-4 pt-[calc(0.375rem+env(safe-area-inset-top))] pb-1.5 backdrop-blur-sm lg:hidden">
      <div className="mr-auto min-w-0">{identity}</div>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label="Buscar"
        aria-disabled={!onSearch}
        onClick={onSearch}
      >
        <Search aria-hidden className="size-5" />
      </Button>
      {account}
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
