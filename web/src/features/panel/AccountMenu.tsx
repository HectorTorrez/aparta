import {
  parseThemePreference,
  THEME_LABELS,
  THEME_PREFERENCES,
  type ThemePreference,
} from "@domain/theme";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { initials } from "@utils/format";
import {
  CircleUserRound,
  Gem,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { saveTheme, useThemePreference } from "@/features/theme/theme";
import { useSignOut } from "@/hooks/useSignOut";
import { useProfile } from "@/queries/profile";
import { sessionQuery } from "@/queries/session";

const THEME_ICONS: Record<ThemePreference, LucideIcon> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

export function StoreAvatar() {
  const { name } = useProfile();
  return (
    <Avatar aria-hidden className="size-9">
      <AvatarFallback className="bg-primary font-bold text-primary-foreground">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function AccountMenu({
  children,
  ...placement
}: {
  children: ReactNode;
} & Pick<ComponentProps<typeof DropdownMenuContent>, "side" | "align">) {
  const { name } = useProfile();
  const { data: user } = useSuspenseQuery(sessionQuery);
  const theme = useThemePreference();
  const signOut = useSignOut();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" {...placement}>
        <DropdownMenuLabel className="px-2.5 py-2">
          <span className="block truncate text-base font-semibold text-foreground">
            {name}
          </span>
          <span className="block truncate text-sm font-normal">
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
          <DropdownMenuItem asChild>
            <Link to="/pro">
              <Gem aria-hidden /> Aparta Pro
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/privacy-policy">
              <ShieldCheck aria-hidden /> Política de privacidad
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="px-2.5">Apariencia</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          aria-label="Apariencia"
          value={theme}
          onValueChange={(next) => saveTheme(parseThemePreference(next))}
        >
          {THEME_PREFERENCES.map((preference) => {
            const Icon = THEME_ICONS[preference];
            return (
              <DropdownMenuRadioItem
                key={preference}
                value={preference}
                onSelect={(event) => event.preventDefault()}
              >
                <Icon aria-hidden /> {THEME_LABELS[preference]}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => void signOut()}
        >
          <LogOut aria-hidden /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
