import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Store } from "../domain/types";
import { errorFeedback } from "../services/feedback";
import { apiUpdateProfile } from "../services/storeApi";
import { useNotify } from "../state/ToastProvider";
import { applyProfileUpdate, type StoreProfile } from "./cacheTransitions";
import { invalidateTargets } from "./invalidation";
import { queryKeys, type QueryScope } from "./keys";
import { STALE_TIME_MS } from "./queryClient";
import { extractErrorMessage } from "./queryState";
import { useStoreScope } from "./useStoreScope";

export const EMPTY_PROFILE: StoreProfile = { name: "", owner: "" };

export function profileQueryOptions(
  scope: QueryScope,
  loadStore: () => Promise<Store>,
  enabled: boolean,
) {
  return queryOptions({
    queryKey: queryKeys.profile.detail(scope),
    queryFn: async (): Promise<StoreProfile> => {
      const store = await loadStore();
      return { name: store.name, owner: store.owner };
    },
    enabled,
    staleTime: scope.fixture === "real" ? STALE_TIME_MS : Infinity,
  });
}

export function useProfileQuery() {
  const { scope, enabled, loadStore } = useStoreScope();
  return useQuery(profileQueryOptions(scope, loadStore, enabled));
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const { scope, isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();

  return useMutation({
    mutationFn: async (profile: StoreProfile) => {
      if (isFixture) return profile;
      return withFreshToken((token) => apiUpdateProfile(token, profile));
    },
    onMutate: async (profile) => {
      const key = queryKeys.profile.detail(scope);
      await queryClient.cancelQueries({ queryKey: queryKeys.profile.all(scope) });
      const previous = queryClient.getQueryData<StoreProfile>(key);
      queryClient.setQueryData<StoreProfile>(key, (current) =>
        applyProfileUpdate(current, profile),
      );
      return { previous, key };
    },
    onError: (cause, _profile, context) => {
      if (context) {
        queryClient.setQueryData(context.key, context.previous);
      }
      errorFeedback();
      notify(
        extractErrorMessage(cause, "No pudimos actualizar tu negocio."),
        "error",
      );
    },
    onSettled: () => {
      if (isFixture) return;
      void invalidateTargets(queryClient, "profile.update", scope);
    },
  });
}
