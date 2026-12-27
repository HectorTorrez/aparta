import { checkoutIdFrom, type BillingStatus } from "@domain/billing";
import type { StoreBrand } from "@domain/brand";
import type { BillingCycle } from "@domain/plans";
import { createServerFn } from "@tanstack/react-start";
import { authedRequest } from "./api.server";

export const getBilling = createServerFn({ method: "GET" }).handler(() =>
  authedRequest<BillingStatus>("/billing"),
);

export const startTrial = createServerFn({ method: "POST" }).handler(() =>
  authedRequest<BillingStatus>("/billing/trial", { method: "POST" }),
);

export const createCheckout = createServerFn({ method: "POST" })
  .validator((data: { cycle: BillingCycle }) => data)
  .handler(({ data }) =>
    authedRequest<{ id: string; url: string }>("/billing/checkouts", {
      method: "POST",
      body: data,
    }),
  );

export const confirmCheckout = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => {
    const id = checkoutIdFrom(data.id);
    if (!id) throw new Error("El pago no es válido.");
    return { id };
  })
  .handler(({ data }) =>
    authedRequest<{ paid: boolean; billing: BillingStatus }>(
      `/billing/checkouts/${data.id}/confirm`,
      { method: "POST" },
    ),
  );

export const getBrand = createServerFn({ method: "GET" }).handler(() =>
  authedRequest<StoreBrand>("/brand"),
);

export const saveBrand = createServerFn({ method: "POST" })
  .validator((data: StoreBrand) => data)
  .handler(({ data }) =>
    authedRequest<StoreBrand>("/brand", { method: "PUT", body: data }),
  );
