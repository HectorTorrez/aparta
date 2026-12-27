import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { PanelSkeleton } from "@/components/RouteFallbacks";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BottomNav, MobileHeader, PanelSidebar } from "@/features/panel/PanelNav";
import { PanelActionsProvider } from "@/features/panel/PanelActionsProvider";
import { readSidebarOpen } from "@/lib/browser";
import { ensurePanelData } from "@/queries/panel";
import { sessionQuery } from "@/queries/session";

export const Route = createFileRoute("/_panel")({
  ssr: "data-only",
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
      { title: "Mi negocio · Aparta" },
      { name: "robots", content: "noindex" },
    ],
  }),
  pendingComponent: PanelPending,
  component: PanelLayout,
});

function PanelPending() {
  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-8">
      <PanelSkeleton />
    </div>
  );
}

function PanelLayout() {
  const [sidebarOpen] = useState(readSidebarOpen);
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <PanelActionsProvider>
        <PanelSidebar />
        <SidebarInset className="min-w-0">
          <MobileHeader />
          <div className="mx-auto w-full max-w-5xl px-4 pt-5 pb-28 sm:px-8 lg:py-10">
            <Outlet />
          </div>
        </SidebarInset>
        <BottomNav />
      </PanelActionsProvider>
    </SidebarProvider>
  );
}
