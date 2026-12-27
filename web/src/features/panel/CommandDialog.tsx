import type { ReactNode } from "react";
import { Command, CommandInput, CommandList } from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function CommandDialog({
  title,
  description,
  placeholder,
  query,
  onQueryChange,
  onClose,
  children,
}: {
  title: string;
  description: string;
  placeholder: string;
  query: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        instant
        className="top-4 translate-y-0 gap-3 overflow-hidden p-2 pt-4 sm:top-[12vh] sm:max-w-xl"
      >
        <DialogHeader className="gap-1 px-3 pr-12">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
        </DialogHeader>
        <Command shouldFilter={false} loop label={title} className="min-w-0 p-0">
          <CommandInput
            value={query}
            onValueChange={onQueryChange}
            placeholder={placeholder}
          />
          <CommandList label="Resultados">{children}</CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
