import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { brandQuery } from "@/queries/billing";
import { useProfile } from "@/queries/profile";
import { BrandEditor } from "./BrandEditor";

export function BrandCard() {
  const { name } = useProfile();
  const brand = useQuery(brandQuery);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Marca en tus enlaces</CardTitle>
        <CardDescription className="text-base">
          Tu cliente la ve al abrir el enlace de su apartado.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-base">
        {brand.data ? (
          <BrandEditor storeName={name || "Tu tienda"} saved={brand.data} />
        ) : brand.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>No pudimos cargar tu marca.</p>
            <Button variant="secondary" onClick={() => void brand.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : (
          <p role="status" className="text-muted-foreground">
            Cargando tu marca…
          </p>
        )}
      </CardContent>
    </Card>
  );
}
