import type { FixtureName } from "../domain/fixtures.ts";

export type QueryScope = {
  userId: string | null;
  fixture: FixtureName;
};

export type MutationKind =
  | "profile.update"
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
  ["aparta", scope.fixture, scope.userId ?? "anonymous"] as const;

export const queryKeys = {
  all: ["aparta"] as const,
  scope: scopeKey,
  profile: {
    all: (scope: QueryScope) => [...scopeKey(scope), "profile"] as const,
    detail: (scope: QueryScope) =>
      [...scopeKey(scope), "profile", "detail"] as const,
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
  overview: {
    all: (scope: QueryScope) => [...scopeKey(scope), "overview"] as const,
    daily: (scope: QueryScope, day: string) =>
      [...scopeKey(scope), "overview", day] as const,
  },
} as const;

export function invalidationKeysFor(
  kind: MutationKind,
  scope: QueryScope,
): readonly (readonly unknown[])[] {
  switch (kind) {
    case "profile.update":
      return [queryKeys.profile.all(scope)];
    case "client.create":
      return [queryKeys.clients.all(scope)];
    case "client.update":
      return [queryKeys.clients.all(scope), queryKeys.reservations.all(scope)];
    case "product.create":
    case "product.updateStock":
    case "product.delete":
      return [queryKeys.products.all(scope)];
    case "reservation.create":
      return [
        queryKeys.reservations.all(scope),
        queryKeys.products.all(scope),
        queryKeys.clients.all(scope),
      ];
    case "reservation.cancel":
      return [queryKeys.reservations.all(scope), queryKeys.products.all(scope)];
    case "reservation.recordPayment":
    case "reservation.markDelivered":
      return [queryKeys.reservations.all(scope)];
  }
}
