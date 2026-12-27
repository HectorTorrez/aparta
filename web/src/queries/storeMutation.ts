import type { Store } from "@domain/types";
import { invalidateTargets, writeOptions } from "@queries/invalidation";
import { invalidationKeysFor, type MutationKind } from "@queries/keys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { useQueryScope } from "./scope";
import { readStore, writeStoreChanges } from "./storeCache";
import { forgetStore } from "./storeSource";

export function useStoreMutation<TInput>({
  kind,
  send,
  apply,
  failure,
}: {
  kind: MutationKind;
  send: (input: TInput) => Promise<unknown>;
  apply: (store: Store, input: TInput) => Store;
  failure: string;
}) {
  const queryClient = useQueryClient();
  const scope = useQueryScope();
  return useMutation({
    ...writeOptions(kind, scope),
    mutationFn: (input: TInput) => send(input),
    onMutate: async (input: TInput) => {
      await Promise.all(
        invalidationKeysFor(kind, scope).map((queryKey) =>
          queryClient.cancelQueries({ queryKey }),
        ),
      );
      const previous = readStore(queryClient, scope);
      if (!previous) return undefined;
      const next = apply(previous, input);
      writeStoreChanges(queryClient, scope, previous, next);
      return { previous, next };
    },
    onError: (cause, _input, context) => {
      if (context)
        writeStoreChanges(queryClient, scope, context.next, context.previous);
      notify(errorMessage(cause, failure), "error");
    },
    onSettled: () => {
      forgetStore(queryClient);
      void invalidateTargets(queryClient, kind, scope);
    },
  });
}
