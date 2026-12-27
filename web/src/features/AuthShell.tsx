import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/display";
import { WalletStack } from "./WalletStack";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="mx-auto flex w-full max-w-md flex-col px-5 py-8">
        <Link to="/" className="self-start rounded-md">
          <Wordmark className="text-3xl" />
        </Link>
        <main className="my-auto py-10">{children}</main>
      </div>
      <aside className="dark hidden bg-[#17171a] p-12 text-foreground lg:grid lg:place-items-center">
        <div className="w-full max-w-md">
          <WalletStack />
          <p className="mt-12 text-3xl leading-tight font-bold tracking-tight text-balance">
            Cada apartado con su saldo, su avance y su fecha de entrega.
          </p>
        </div>
      </aside>
    </div>
  );
}
