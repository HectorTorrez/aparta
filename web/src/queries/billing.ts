import type { StoreBrand } from "@domain/billing";
import type { BillingCycle } from "@domain/plans";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { openPaymentPage } from "@/lib/browser";
import { errorMessage } from "@/lib/errors";
import { resizePhoto } from "@/lib/photo";
import { notify } from "@/lib/toast";
import {
  confirmCheckout,
  createCheckout,
  getBilling,
  getBrand,
  saveBrand,
  startTrial,
} from "@/server/billing.functions";
import { uploadPhoto } from "@/server/store.functions";

const CONFIRM_INTERVAL_MS = 3000;
export const CONFIRM_ATTEMPTS = 10;

export const billingQuery = queryOptions({
  queryKey: ["billing", "status"],
  queryFn: () => getBilling(),
  staleTime: 30_000,
});

export const brandQuery = queryOptions({
  queryKey: ["billing", "brand"],
  queryFn: () => getBrand(),
  staleTime: Infinity,
});

export const checkoutQuery = (id: string) =>
  queryOptions({
    queryKey: ["billing", "checkout", id],
    queryFn: async ({ client }) => {
      const result = await confirmCheckout({ data: { id } });
      if (result.paid)
        client.setQueryData(billingQuery.queryKey, result.billing);
      return result;
    },
    staleTime: Infinity,
    refetchInterval: ({ state }) =>
      state.data?.paid || state.dataUpdateCount >= CONFIRM_ATTEMPTS
        ? false
        : CONFIRM_INTERVAL_MS,
  });

export function useStartTrial() {
  const queryClient = useQueryClient();
  const send = useServerFn(startTrial);
  return useMutation({
    mutationFn: () => send(),
    onSuccess: (status) => {
      queryClient.setQueryData(billingQuery.queryKey, status);
      notify("Tu prueba de Aparta Pro empezó.");
    },
    onError: (cause) =>
      notify(errorMessage(cause, "No pudimos iniciar tu prueba."), "error"),
  });
}

export function useCheckout() {
  const send = useServerFn(createCheckout);
  return useMutation({
    mutationFn: async (cycle: BillingCycle) =>
      openPaymentPage((await send({ data: { cycle } })).url),
    onError: (cause) =>
      notify(errorMessage(cause, "No pudimos abrir el pago."), "error"),
  });
}

export function usePhotoUpload() {
  const send = useServerFn(uploadPhoto);
  return async (file: File): Promise<string> => {
    const data = new FormData();
    data.set("photo", await resizePhoto(file), "foto.jpg");
    return (await send({ data })).url;
  };
}

export function useSaveBrand() {
  const queryClient = useQueryClient();
  const send = useServerFn(saveBrand);
  return useMutation({
    mutationFn: (data: StoreBrand) => send({ data }),
    onSuccess: (saved) => {
      queryClient.setQueryData(brandQuery.queryKey, saved);
      notify("Tu marca ya aparece en los enlaces de tus clientes.");
    },
    onError: (cause) =>
      notify(errorMessage(cause, "No pudimos guardar tu marca."), "error"),
  });
}
