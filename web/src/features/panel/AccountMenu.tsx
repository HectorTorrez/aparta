import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { initials } from "@utils/format";
import { CircleUserRound, Gem, LifeBuoy, LogOut } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSignOut } from "@/hooks/useSignOut";
import { useProfile } from "@/queries/profile";
import { sessionQuery } from "@/queries/session";

export function StoreAvatar() {
  const { name } = useProfile();
  return (
    <Avatar aria-hidden className="size-9">
      <AvatarFallback
        data-initials={initials(name)}
        className="bg-primary font-bold text-primary-foreground before:content-[attr(data-initials)]"
      />
    </Avatar>
  );
}

export function AccountMenu({
  children,
  ...placement
}: {
  children: ReactNode;
} & Pick<ComponentProps<typeof DropdownMenuContent>, "side" | "align">) {
  const { data: user } = useSuspenseQuery(sessionQuery);
  const signOut = useSignOut();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" {...placement}>
        <DropdownMenuLabel className="px-2.5 py-2">
          <span
            title={user?.email}
            className="block truncate text-sm font-normal"
          >
            {user?.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link to="/cuenta">
              <CircleUserRound aria-hidden /> Cuenta
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="lg:hidden">
            <Link to="/pro">
              <Gem aria-hidden /> Aparta Pro
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/soporte">
              <LifeBuoy aria-hidden /> Ayuda y soporte
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void signOut()}>
          <LogOut aria-hidden /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
