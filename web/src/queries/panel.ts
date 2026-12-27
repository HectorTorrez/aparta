import type { QueryScope } from "@queries/keys";
import { classifyQueryState, combineQueryStates } from "@queries/queryState";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { clientsQuery } from "./clients";
import { productsQuery } from "./products";
import { profileQuery } from "./profile";
import { reservationsQuery } from "./reservations";
import { useQueryScope } from "./scope";

export const ensurePanelData = (client: QueryClient, scope: QueryScope) =>
  Promise.all([
    client.ensureQueryData(profileQuery(scope)),
    client.ensureQueryData(productsQuery(scope)),
    client.ensureQueryData(reservationsQuery(scope)),
    client.ensureQueryData(clientsQuery(scope)),
  ]);

export function usePanelSync() {
  const scope = useQueryScope();
  const queries = [
    useQuery(profileQuery(scope)),
    useQuery(productsQuery(scope)),
    useQuery(reservationsQuery(scope)),
    useQuery(clientsQuery(scope)),
  ];
  const { banner } = classifyQueryState(combineQueryStates(queries), {
    hasData: queries.every((query) => query.data !== undefined),
    isEmpty: false,
    fallbackError: "No pudimos actualizar tus datos.",
  });
  return {
    banner,
    refresh: () => void Promise.all(queries.map((query) => query.refetch())),
  };
}
