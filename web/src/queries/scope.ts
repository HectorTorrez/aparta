import type { QueryScope } from "@queries/keys";
import { getRouteApi } from "@tanstack/react-router";
import { useMemo } from "react";

const panelRoute = getRouteApi("/_panel");

export function useQueryScope(): QueryScope {
  const userId = panelRoute.useRouteContext({
    select: (context) => context.userId,
  });
  return useMemo(() => ({ userId }), [userId]);
}
