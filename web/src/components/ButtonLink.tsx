import { createLink } from "@tanstack/react-router";
import { cn } from "cn";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { buttonVariants } from "@/components/ui/button";

function ButtonAnchor({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return (
    <a
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export const ButtonLink = createLink(ButtonAnchor);

export function ExternalButton(props: ComponentProps<typeof ButtonAnchor>) {
  return <ButtonAnchor target="_blank" rel="noreferrer" {...props} />;
}
