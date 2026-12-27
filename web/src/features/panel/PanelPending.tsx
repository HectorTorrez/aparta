import { useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { readSidebarOpen } from "@/lib/sidebarState";
import {
  BottomNav,
  MobileHeaderSkeleton,
  PanelSidebarSkeleton,
} from "./PanelNav";
import { pageSkeletonFor } from "./pageSkeletons";
import { PANEL_CONTENT } from "./sharedClasses";

export function PanelPending() {
  const [sidebarOpen] = useState(readSidebarOpen);
  const PageSkeleton = useRouterState({
    select: ({ matches }) => pageSkeletonFor(matches.at(-1)?.routeId),
  });
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <PanelSidebarSkeleton />
      <SidebarInset className="min-w-0">
        <MobileHeaderSkeleton />
        <div className={PANEL_CONTENT}>
          <p role="status" className="sr-only">
            Cargando
          </p>
          <div inert>{PageSkeleton && <PageSkeleton />}</div>
        </div>
      </SidebarInset>
      <BottomNav />
    </SidebarProvider>
  );
}
