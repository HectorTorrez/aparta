import { updateProfile } from "@domain/store";
import type { ProfileInput } from "@domain/validation";
import { queryKeys, type QueryScope } from "@queries/keys";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { saveProfile } from "@/server/store.functions";
import { useQueryScope } from "./scope";
import type { StoreProfile } from "./storeCache";
import { useStoreMutation } from "./storeMutation";
import { loadStore, STORE_STALE_MS } from "./storeSource";

export const profileQuery = (scope: QueryScope) =>
  queryOptions({
    queryKey: queryKeys.profile.detail(scope),
    queryFn: async ({ client }): Promise<StoreProfile> => {
      const { name, owner } = await loadStore(client);
      return { name, owner };
    },
    staleTime: STORE_STALE_MS,
  });

export const useProfile = () =>
  useSuspenseQuery(profileQuery(useQueryScope())).data;

export function useSaveProfile() {
  const send = useServerFn(saveProfile);
  return useStoreMutation<ProfileInput>({
    kind: "profile.update",
    send: (data) => send({ data }),
    apply: updateProfile,
    failure: "No pudimos actualizar tu perfil.",
  });
}
