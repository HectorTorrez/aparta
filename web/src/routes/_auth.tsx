import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AuthShell } from "@/features/AuthShell";
import { sessionQuery } from "@/queries/session";

export const Route = createFileRoute("/_auth")({
  beforeLoad: async ({ context }) => {
    if (await context.queryClient.ensureQueryData(sessionQuery))
      throw redirect({ to: "/resumen" });
  },
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <AuthShell>
      <Outlet />
    </AuthShell>
  );
}
