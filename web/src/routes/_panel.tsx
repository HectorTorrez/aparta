import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { PanelSkeleton } from "@/components/RouteFallbacks";
import { BottomNav, MobileHeader, Sidebar } from "@/features/PanelNav";
import { sessionQuery } from "@/queries/session";
import { storeQuery } from "@/queries/store";

export const Route = createFileRoute("/_panel")({
  ssr: "data-only",
  beforeLoad: async ({ context, location }) => {
    if (!(await context.queryClient.ensureQueryData(sessionQuery)))
      throw redirect({ to: "/login", search: { volver: location.href } });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(storeQuery),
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
  return (
    <div className="lg:flex">
      <Sidebar />
      <div className="min-w-0 grow">
        <MobileHeader />
        <main className="mx-auto max-w-5xl px-4 pt-5 pb-28 sm:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
