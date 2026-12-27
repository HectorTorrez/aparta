import { RefreshCw, TriangleAlert } from "lucide-react";
import { cx } from "@/components/ui";
import { usePanelSync } from "@/queries/panel";

export function SyncStatus({ className }: { className?: string }) {
  const { banner, refresh } = usePanelSync();
  const failed = banner.kind === "stale-error";
  return (
    <div className={cx("flex min-h-6 items-center text-sm", className)}>
      {banner.kind === "background-refetch" && (
        <span className="inline-flex items-center gap-1.5 text-ink-soft">
          <RefreshCw
            size={14}
            aria-hidden
            className="animate-spin motion-reduce:animate-none"
          />
          Actualizando…
        </span>
      )}
      {(failed || banner.kind === "stale-data") && (
        <button
          type="button"
          title={failed ? banner.message : undefined}
          onClick={refresh}
          className={cx(
            "inline-flex min-h-6 items-center gap-1.5 rounded-md font-medium hover:underline",
            failed ? "text-bad" : "text-ink-soft",
          )}
        >
          {failed ? (
            <TriangleAlert size={14} aria-hidden />
          ) : (
            <RefreshCw size={14} aria-hidden />
          )}
          {failed ? "Sin actualizar. Reintentar" : "Actualizar datos"}
        </button>
      )}
      <span role="status" className="sr-only">
        {failed && banner.message}
      </span>
    </div>
  );
}
