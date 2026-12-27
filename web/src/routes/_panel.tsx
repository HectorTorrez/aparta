import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav, MobileHeader, PanelSidebar } from "@/features/panel/PanelNav";
import { PanelActionsProvider } from "@/features/panel/PanelActionsProvider";
import { PanelPending } from "@/features/panel/PanelPending";
import { PANEL_CONTENT } from "@/features/panel/sharedClasses";
import { readSidebarOpen } from "@/lib/sidebarState";
import { ensurePanelData } from "@/queries/panel";
import { sessionQuery } from "@/queries/session";

export const Route = createFileRoute("/_panel")({
  ssr: "data-only",
  codeSplitGroupings: [
    ["component", "pendingComponent"],
    ["errorComponent"],
    ["notFoundComponent"],
  ],
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(sessionQuery);
    if (!user)
      throw redirect({ to: "/login", search: { volver: location.href } });
    return { userId: user.id };
  },
  loader: async ({ context }) => {
    await ensurePanelData(context.queryClient, { userId: context.userId });
  },
  head: () => ({
    meta: [
      { title: "Aparta" },
      { name: "robots", content: "noindex" },
    ],
  }),
  pendingComponent: PendingPanel,
  component: PanelLayout,
});

function PendingPanel() {
  return (
    <TooltipProvider delayDuration={200}>
      <PanelPending />
    </TooltipProvider>
  );
}

function PanelLayout() {
  const [sidebarOpen] = useState(readSidebarOpen);
  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider defaultOpen={sidebarOpen}>
        <PanelActionsProvider>
          <PanelSidebar />
          <SidebarInset className="min-w-0">
            <MobileHeader />
            <div className={PANEL_CONTENT}>
              <Outlet />
            </div>
          </SidebarInset>
          <BottomNav />
        </PanelActionsProvider>
      </SidebarProvider>
    </TooltipProvider>
  );
}
