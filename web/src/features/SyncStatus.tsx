import { cn } from "cn";
import { RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePanelSync } from "@/queries/panel";

export function SyncStatus({ className }: { className?: string }) {
  const { banner, refresh } = usePanelSync();
  const failed = banner.kind === "stale-error";
  return (
    <div className={cn("flex min-h-6 items-center text-sm", className)}>
      {banner.kind === "background-refetch" && (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <RefreshCw
            size={14}
            aria-hidden
            className="animate-spin motion-reduce:animate-none"
          />
          Actualizando…
        </span>
      )}
      {(failed || banner.kind === "stale-data") && (
        <Button
          variant="link"
          size="xs"
          title={failed ? banner.message : undefined}
          onClick={refresh}
          className={cn(
            "px-0 text-sm font-medium",
            failed ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {failed ? (
            <TriangleAlert size={14} aria-hidden />
          ) : (
            <RefreshCw size={14} aria-hidden />
          )}
          {failed ? "Sin actualizar. Reintentar" : "Actualizar datos"}
        </Button>
      )}
      <span role="status" className="sr-only">
        {failed && banner.message}
      </span>
    </div>
  );
}
