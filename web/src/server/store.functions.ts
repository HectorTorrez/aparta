import type { Client, Payment, Product, Reservation, Store } from "@domain/types";
import type { ProfileInput } from "@domain/validation";
import { createServerFn } from "@tanstack/react-start";
import { authedRequest } from "./api.server";
import { readId } from "./input";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const getStore = createServerFn({ method: "GET" }).handler(
  async (): Promise<Store> => {
    const store = await authedRequest<Store>("/store");
    return {
      ...store,
      clients: store.clients ?? [],
      products: store.products ?? [],
      reservations: (store.reservations ?? []).map((item) => ({
        ...item,
        payments: item.payments ?? [],
      })),
    };
  },
);

export const saveProfile = createServerFn({ method: "POST" })
  .validator((data: ProfileInput) => data)
  .handler(({ data }) =>
    authedRequest<ProfileInput>("/profile", { method: "PATCH", body: data }),
  );

export const createClient = createServerFn({ method: "POST" })
  .validator((data: Client) => data)
  .handler(({ data }) =>
    authedRequest<Client>("/clients", { method: "POST", body: data }),
  );

export type UpdateClientInput = {
  id: string;
  name: string;
  phone: string;
  previousClient?: string;
};

export const updateClient = createServerFn({ method: "POST" })
  .validator((data: UpdateClientInput) => ({ ...data, id: readId(data, "id") }))
  .handler(({ data: { id, ...body } }) =>
    authedRequest<Client>(`/clients/${id}`, { method: "PATCH", body }),
  );

export const createProduct = createServerFn({ method: "POST" })
  .validator((data: Product) => data)
  .handler(({ data }) =>
    authedRequest<Product>("/products", { method: "POST", body: data }),
  );

export const updateStock = createServerFn({ method: "POST" })
  .validator((data: { id: string; stock: number }) => ({
    id: readId(data, "id"),
    stock: data.stock,
  }))
  .handler(({ data }) =>
    authedRequest<{ stock: number }>(`/products/${data.id}/stock`, {
      method: "PATCH",
      body: { stock: data.stock },
    }),
  );

export const deleteProduct = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => ({ id: readId(data, "id") }))
  .handler(({ data }) =>
    authedRequest<{ ok: boolean }>(`/products/${data.id}`, {
      method: "DELETE",
    }),
  );

export const createReservation = createServerFn({ method: "POST" })
  .validator((data: Reservation) => data)
  .handler(({ data }) =>
    authedRequest<Reservation>("/reservations", { method: "POST", body: data }),
  );

export const cancelReservation = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => ({ id: readId(data, "id") }))
  .handler(({ data }) =>
    authedRequest<{ ok: boolean }>(`/reservations/${data.id}`, {
      method: "DELETE",
    }),
  );

export const recordPayment = createServerFn({ method: "POST" })
  .validator((data: { id: string; payment: Payment }) => ({
    id: readId(data, "id"),
    payment: data.payment,
  }))
  .handler(({ data }) =>
    authedRequest<Payment>(`/reservations/${data.id}/payments`, {
      method: "POST",
      body: data.payment,
    }),
  );

export const markDelivered = createServerFn({ method: "POST" })
  .validator((data: { id: string; date: string }) => ({
    id: readId(data, "id"),
    date: data.date,
  }))
  .handler(({ data }) =>
    authedRequest<{ ok: boolean }>(`/reservations/${data.id}/deliver`, {
      method: "POST",
      body: { date: data.date },
    }),
  );

export const createPublicLink = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => ({ id: readId(data, "id") }))
  .handler(({ data }) =>
    authedRequest<{ url: string }>(`/reservations/${data.id}/share`, {
      method: "POST",
    }),
  );

export const uploadPhoto = createServerFn({ method: "POST" })
  .validator((data: FormData) => {
    const file = data instanceof FormData ? data.get("photo") : null;
    if (!(file instanceof Blob) || file.size === 0)
      throw new Error("Falta el archivo de imagen.");
    if (file.size > MAX_PHOTO_BYTES)
      throw new Error("La foto supera el límite permitido de 5 MB.");
    return file;
  })
  .handler(({ data }) =>
    authedRequest<{ url: string }>("/uploads/photos", {
      method: "POST",
      file: data,
    }),
  );
