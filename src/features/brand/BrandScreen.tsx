import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import { useBrandQuery } from "@/queries/brandQueries";
import { useProfileQuery } from "@/queries/profileQueries";
import { extractErrorMessage } from "@/queries/queryState";
import { BrandForm } from "./BrandForm";

export function BrandScreen({ onComplete }: { onComplete: () => void }) {
  const brand = useBrandQuery();
  const { data: profile } = useProfileQuery();
  if (brand.data) {
    return (
      <BrandForm
        saved={brand.data}
        storeName={profile?.name || "Tu tienda"}
        onComplete={onComplete}
      />
    );
  }
  if (brand.isError) {
    return (
      <QueryErrorState
        message={extractErrorMessage(
          brand.error,
          "No pudimos cargar tu marca.",
        )}
        onRetry={() => void brand.refetch()}
      />
    );
  }
  return <QueryLoadingState label="Cargando tu marca…" />;
}
