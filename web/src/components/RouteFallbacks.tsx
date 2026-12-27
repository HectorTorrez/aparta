import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "./ButtonLink";
import { EmptyState } from "./display";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queries = useQueryErrorResetBoundary();
  const retry = () => {
    queries.reset();
    reset();
    void router.invalidate();
  };
  return (
    <div className="mx-auto max-w-lg p-4 py-16">
      <EmptyState
        title="No pudimos cargar esta página"
        body={errorMessage(error, "Intenta de nuevo en un momento.")}
      >
        <Button onClick={retry}>Reintentar</Button>
      </EmptyState>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-lg p-4 py-16">
      <EmptyState
        title="No encontramos esta página"
        body="Revisa la dirección o vuelve al inicio."
      >
        <ButtonLink to="/">Ir al inicio</ButtonLink>
      </EmptyState>
    </div>
  );
}
