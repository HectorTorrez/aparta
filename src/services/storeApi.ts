import type {
  Client,
  Payment,
  Product,
  Reservation,
  Store,
} from "../domain/types";
import { apiBaseUrl, authHeaders } from "./authApi";

async function authedJson<T>(
  path: string,
  token: string,
  options: { method: string; body?: unknown },
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method: options.method,
      headers: authHeaders(token),
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor. Verifica que el backend esté corriendo.",
    );
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message =
      typeof payload?.error === "string"
        ? payload.error
        : "No pudimos guardar el cambio en el servidor.";
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  return (await response.json().catch(() => ({}))) as T;
}

export async function fetchStore(token: string): Promise<Store> {
  const store = await authedJson<Store>("/store", token, { method: "GET" });
  return {
    ...store,
    clients: Array.isArray(store.clients) ? store.clients : [],
  };
}

export function apiCreateClient(token: string, client: Client): Promise<Client> {
  return authedJson<Client>("/clients", token, {
    method: "POST",
    body: client,
  });
}

export function apiUpdateClient(
  token: string,
  clientId: string,
  payload: { name: string; phone: string; previousClient?: string },
): Promise<Client> {
  return authedJson<Client>(`/clients/${encodeURIComponent(clientId)}`, token, {
    method: "PATCH",
    body: payload,
  });
}

export function apiUpdateProfile(
  token: string,
  profile: { name: string; owner: string },
): Promise<{ name: string; owner: string }> {
  return authedJson("/profile", token, { method: "PATCH", body: profile });
}

export function apiCreateProduct(
  token: string,
  product: Product,
): Promise<Product> {
  return authedJson<Product>("/products", token, {
    method: "POST",
    body: product,
  });
}

export function apiCreateReservation(
  token: string,
  reservation: Reservation,
): Promise<Reservation> {
  return authedJson<Reservation>("/reservations", token, {
    method: "POST",
    body: reservation,
  });
}

export function apiRecordPayment(
  token: string,
  reservationId: string,
  payment: Payment,
): Promise<Payment> {
  return authedJson<Payment>(
    `/reservations/${encodeURIComponent(reservationId)}/payments`,
    token,
    { method: "POST", body: payment },
  );
}

export function apiMarkDelivered(
  token: string,
  reservationId: string,
  date: string,
): Promise<{ ok: boolean }> {
  return authedJson<{ ok: boolean }>(
    `/reservations/${encodeURIComponent(reservationId)}/deliver`,
    token,
    { method: "POST", body: { date } },
  );
}

export function apiUpdateProductStock(
  token: string,
  productId: string,
  stock: number,
): Promise<{ stock: number }> {
  return authedJson<{ stock: number }>(
    `/products/${encodeURIComponent(productId)}/stock`,
    token,
    { method: "PATCH", body: { stock } },
  );
}

export function apiDeleteProduct(
  token: string,
  productId: string,
): Promise<{ ok: boolean }> {
  return authedJson<{ ok: boolean }>(
    `/products/${encodeURIComponent(productId)}`,
    token,
    { method: "DELETE" },
  );
}

export function apiCancelReservation(
  token: string,
  reservationId: string,
): Promise<{ ok: boolean }> {
  return authedJson<{ ok: boolean }>(
    `/reservations/${encodeURIComponent(reservationId)}`,
    token,
    { method: "DELETE" },
  );
}

export function apiCreatePublicLink(
  token: string,
  reservationId: string,
): Promise<{ token: string; url: string }> {
  return authedJson<{ token: string; url: string }>(
    `/reservations/${encodeURIComponent(reservationId)}/share`,
    token,
    { method: "POST" },
  );
}

export async function apiUploadProductPhoto(
  token: string,
  localUri: string,
): Promise<string> {
  if (/^https?:\/\//.test(localUri)) return localUri;
  const form = new FormData();
  form.append("file", {
    uri: localUri,
    name: "photo.jpg",
    type: "image/jpeg",
  } as unknown as Blob);
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/uploads/photos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new Error(
      "No pudimos conectar con el servidor para subir las fotos.",
    );
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message =
      typeof payload?.error === "string"
        ? payload.error
        : "No pudimos subir la foto del producto.";
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }
  const payload = (await response.json()) as { url?: string };
  if (!payload.url) {
    throw new Error("El servidor no devolvió la dirección de la foto.");
  }
  return payload.url;
}
