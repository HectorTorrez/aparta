import type { LinkProps } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "./ButtonLink";

export function BackLink({
  to,
  children,
}: {
  to: LinkProps["to"];
  children: ReactNode;
}) {
  return (
    <ButtonLink
      to={to}
      variant="ghost"
      className="mb-3 -ml-3 px-3 text-muted-foreground"
    >
      <ChevronLeft aria-hidden /> {children}
    </ButtonLink>
  );
}
