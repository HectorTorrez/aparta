import { queryOptions } from "@tanstack/react-query";
import { getCurrentUser } from "@/server/auth.functions";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: () => getCurrentUser(),
  staleTime: 60_000,
});
