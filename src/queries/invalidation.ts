import {
  queryKeys,
  WRITE_TARGETS,
  type MutationKind,
  type QueryScope,
  type StoreDomain,
} from "./keys.ts";

type PendingWrite = { options: { meta?: Record<string, unknown> } };

type InvalidationClient = {
  isMutating(filters: {
    mutationKey: readonly unknown[];
    predicate: (mutation: PendingWrite) => boolean;
  }): number;
  invalidateQueries(filters: {
    queryKey: readonly unknown[];
    refetchType: "active";
  }): Promise<void>;
};

export const writeOptions = (kind: MutationKind, scope: QueryScope) => ({
  mutationKey: queryKeys.writes(scope),
  scope: { id: queryKeys.writes(scope).join("/") },
  meta: { writes: WRITE_TARGETS[kind] },
});

const writesTo =
  (domain: StoreDomain) =>
  ({ options }: PendingWrite) =>
    Array.isArray(options.meta?.writes) &&
    options.meta.writes.includes(domain);

export async function invalidateTargets(
  client: InvalidationClient,
  kind: MutationKind,
  scope: QueryScope,
): Promise<void> {
  const settledDomains = WRITE_TARGETS[kind].filter(
    (domain) =>
      client.isMutating({
        mutationKey: queryKeys.writes(scope),
        predicate: writesTo(domain),
      }) <= 1,
  );
  await Promise.all(
    settledDomains.map((domain) =>
      client.invalidateQueries({
        queryKey: queryKeys[domain].all(scope),
        refetchType: "active",
      }),
    ),
  );
}
