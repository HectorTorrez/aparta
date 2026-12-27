export type QueryScope = {
  userId: string | null;
};

export type StoreDomain =
  | "profile"
  | "brand"
  | "products"
  | "reservations"
  | "clients";

export type MutationKind =
  | "profile.update"
  | "brand.update"
  | "client.create"
  | "client.update"
  | "product.create"
  | "product.updateStock"
  | "product.delete"
  | "reservation.create"
  | "reservation.cancel"
  | "reservation.recordPayment"
  | "reservation.markDelivered";

const scopeKey = (scope: QueryScope) =>
  ["aparta", scope.userId ?? "anonymous"] as const;

export const queryKeys = {
  all: ["aparta"] as const,
  scope: scopeKey,
  writes: (scope: QueryScope) => [...scopeKey(scope), "writes"] as const,
  profile: {
    all: (scope: QueryScope) => [...scopeKey(scope), "profile"] as const,
    detail: (scope: QueryScope) =>
      [...scopeKey(scope), "profile", "detail"] as const,
  },
  brand: {
    all: (scope: QueryScope) => [...scopeKey(scope), "brand"] as const,
    detail: (scope: QueryScope) =>
      [...scopeKey(scope), "brand", "detail"] as const,
  },
  products: {
    all: (scope: QueryScope) => [...scopeKey(scope), "products"] as const,
    list: (scope: QueryScope) =>
      [...scopeKey(scope), "products", "list"] as const,
    detail: (scope: QueryScope, productId: string) =>
      [...scopeKey(scope), "products", "detail", productId] as const,
  },
  reservations: {
    all: (scope: QueryScope) => [...scopeKey(scope), "reservations"] as const,
    list: (scope: QueryScope) =>
      [...scopeKey(scope), "reservations", "list"] as const,
    detail: (scope: QueryScope, reservationId: string) =>
      [...scopeKey(scope), "reservations", "detail", reservationId] as const,
    payments: (scope: QueryScope, reservationId: string) =>
      [
        ...scopeKey(scope),
        "reservations",
        "detail",
        reservationId,
        "payments",
      ] as const,
  },
  clients: {
    all: (scope: QueryScope) => [...scopeKey(scope), "clients"] as const,
    list: (scope: QueryScope) =>
      [...scopeKey(scope), "clients", "list"] as const,
    detail: (scope: QueryScope, clientKey: string) =>
      [...scopeKey(scope), "clients", "detail", clientKey] as const,
  },
  billing: {
    status: (scope: QueryScope) =>
      [...scopeKey(scope), "billing", "status"] as const,
  },
  publicLinks: {
    detail: (scope: QueryScope, reservationId: string) =>
      [...scopeKey(scope), "public-links", "detail", reservationId] as const,
  },
  overview: {
    all: (scope: QueryScope) => [...scopeKey(scope), "overview"] as const,
    daily: (scope: QueryScope, day: string) =>
      [...scopeKey(scope), "overview", day] as const,
  },
} as const;

export const WRITE_TARGETS: Record<MutationKind, readonly StoreDomain[]> = {
  "profile.update": ["profile"],
  "brand.update": ["brand"],
  "client.create": ["clients"],
  "client.update": ["clients", "reservations"],
  "product.create": ["products"],
  "product.updateStock": ["products"],
  "product.delete": ["products"],
  "reservation.create": ["reservations", "products", "clients"],
  "reservation.cancel": ["reservations", "products"],
  "reservation.recordPayment": ["reservations"],
  "reservation.markDelivered": ["reservations"],
};

export const invalidationKeysFor = (
  kind: MutationKind,
  scope: QueryScope,
): readonly (readonly unknown[])[] =>
  WRITE_TARGETS[kind].map((domain) => queryKeys[domain].all(scope));
