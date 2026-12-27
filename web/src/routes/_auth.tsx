import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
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
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8">
      <Link to="/" className="self-start text-3xl font-bold tracking-tighter">
        aparta
      </Link>
      <main className="my-auto py-10">
        <Outlet />
      </main>
    </div>
  );
}
