import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import {
  applyClientCreate,
  applyClientUpdate,
  applyMarkDelivered,
  applyPaymentRecord,
  applyProductCreate,
  applyProductDelete,
  applyProductStockUpdate,
  applyProfileUpdate,
  applyReservationCancel,
  applyReservationCreate,
} from "../src/queries/cacheTransitions.ts";
import {
  invalidateTargets,
  writeOptions,
} from "../src/queries/invalidation.ts";
import {
  invalidationKeysFor,
  queryKeys,
  type MutationKind,
  type QueryScope,
} from "../src/queries/keys.ts";
import {
  classifyQueryState,
  combineQueryStates,
  shouldRetryQuery,
  type QuerySnapshot,
} from "../src/queries/queryState.ts";
import { createCoalescedLoader } from "../src/queries/storeLoader.ts";
import type { Product, Reservation } from "../src/domain/types.ts";

const scopeA: QueryScope = { userId: "user-1" };
const scopeB: QueryScope = { userId: "user-2" };
const anonymousScope: QueryScope = { userId: null };

const baseProduct: Product = {
  id: "p1",
  name: "Bolso de piel",
  category: "Bolsos",
  price: 120,
  image: "",
  stock: 2,
};

const secondProduct: Product = {
  id: "p2",
  name: "Reloj dorado",
  category: "Accesorios",
  price: 85,
  image: "",
  stock: 1,
};

const baseReservation: Reservation = {
  id: "AP-000001",
  client: "Ana López",
  phone: "50370001111",
  productId: "p1",
  total: 120,
  date: "2026-04-01",
  due: "2026-04-15",
  payments: [{ id: "pay-1", amount: 40, date: "2026-04-01" }],
};

const secondReservation: Reservation = {
  id: "AP-000002",
  client: "María Pérez",
  phone: "50370002222",
  productId: "p2",
  total: 85,
  date: "2026-04-02",
  due: "2026-04-20",
  payments: [],
};

const baseQuery = (overrides: Partial<QuerySnapshot> = {}): QuerySnapshot => ({
  isPending: false,
  isError: false,
  isFetching: false,
  isStale: false,
  dataUpdatedAt: 1000,
  error: null,
  ...overrides,
});

test("las query keys son jerárquicas por dominio y aíslan a cada usuario", () => {
  assert.deepEqual(queryKeys.scope(scopeA), ["aparta", "user-1"]);
  assert.deepEqual(queryKeys.profile.detail(scopeA), [
    "aparta",
    "user-1",
    "profile",
    "detail",
  ]);
  assert.deepEqual(queryKeys.products.list(scopeA), [
    "aparta",
    "user-1",
    "products",
    "list",
  ]);
  assert.deepEqual(queryKeys.reservations.payments(scopeA, "AP-1"), [
    "aparta",
    "user-1",
    "reservations",
    "detail",
    "AP-1",
    "payments",
  ]);
  assert.notDeepEqual(
    queryKeys.products.list(scopeA),
    queryKeys.products.list(scopeB),
  );
  assert.notDeepEqual(
    queryKeys.products.list(scopeA),
    queryKeys.products.list(anonymousScope),
  );
});

test("invalidationKeysFor invalida solo los dominios afectados por cada escritura", () => {
  assert.deepEqual(invalidationKeysFor("profile.update", scopeA), [
    queryKeys.profile.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("client.create", scopeA), [
    queryKeys.clients.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("client.update", scopeA), [
    queryKeys.clients.all(scopeA),
    queryKeys.reservations.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("product.create", scopeA), [
    queryKeys.products.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("product.updateStock", scopeA), [
    queryKeys.products.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("product.delete", scopeA), [
    queryKeys.products.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("reservation.recordPayment", scopeA), [
    queryKeys.reservations.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("reservation.markDelivered", scopeA), [
    queryKeys.reservations.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("reservation.create", scopeA), [
    queryKeys.reservations.all(scopeA),
    queryKeys.products.all(scopeA),
    queryKeys.clients.all(scopeA),
  ]);
  assert.deepEqual(invalidationKeysFor("reservation.cancel", scopeA), [
    queryKeys.reservations.all(scopeA),
    queryKeys.products.all(scopeA),
  ]);
});

test("classifyQueryState cubre loading, error, empty, background-refetch, stale-data y stale-error", () => {
  const loading = classifyQueryState(
    baseQuery({ isPending: true, isFetching: true, dataUpdatedAt: 0 }),
    { hasData: false, isEmpty: true },
  );
  assert.equal(loading.view, "loading");
  assert.deepEqual(loading.banner, { kind: "none" });

  const initialError = classifyQueryState(
    baseQuery({
      isError: true,
      error: new Error("Sin conexión"),
      dataUpdatedAt: 0,
    }),
    { hasData: false, isEmpty: true },
  );
  assert.equal(initialError.view, "error");
  assert.equal(initialError.errorMessage, "Sin conexión");

  const empty = classifyQueryState(baseQuery(), {
    hasData: true,
    isEmpty: true,
  });
  assert.equal(empty.view, "empty");
  assert.deepEqual(empty.banner, { kind: "none" });

  const backgroundRefetch = classifyQueryState(
    baseQuery({ isFetching: true, isStale: true }),
    { hasData: true, isEmpty: false },
  );
  assert.equal(backgroundRefetch.view, "ready");
  assert.deepEqual(backgroundRefetch.banner, { kind: "background-refetch" });

  const staleData = classifyQueryState(
    baseQuery({ isStale: true, dataUpdatedAt: 12345 }),
    { hasData: true, isEmpty: false },
  );
  assert.equal(staleData.view, "ready");
  assert.deepEqual(staleData.banner, {
    kind: "stale-data",
    dataUpdatedAt: 12345,
  });

  const staleError = classifyQueryState(
    baseQuery({ isError: true, error: new Error("Timeout"), isStale: true }),
    { hasData: true, isEmpty: false },
  );
  assert.equal(staleError.view, "ready");
  assert.deepEqual(staleError.banner, {
    kind: "stale-error",
    message: "Timeout",
  });
});

test("combineQueryStates agrega estados de múltiples consultas de dominio", () => {
  const combined = combineQueryStates([
    baseQuery({ dataUpdatedAt: 2000 }),
    baseQuery({ isFetching: true, isStale: true, dataUpdatedAt: 1500 }),
  ]);
  assert.equal(combined.isPending, false);
  assert.equal(combined.isFetching, true);
  assert.equal(combined.isStale, true);
  assert.equal(combined.dataUpdatedAt, 1500);
});

test("shouldRetryQuery omite errores 4xx y reintenta fallas transitorias hasta 2 veces", () => {
  const unauthorized = Object.assign(new Error("Unauthorized"), {
    status: 401,
  });
  const notFound = Object.assign(new Error("Not Found"), { status: 404 });
  const serverError = Object.assign(new Error("Server Error"), { status: 503 });

  assert.equal(shouldRetryQuery(0, unauthorized), false);
  assert.equal(shouldRetryQuery(0, notFound), false);
  assert.equal(shouldRetryQuery(0, serverError), true);
  assert.equal(shouldRetryQuery(1, serverError), true);
  assert.equal(shouldRetryQuery(2, serverError), false);
  assert.equal(shouldRetryQuery(0, new Error("Network")), true);
});

test("las transiciones optimistas de caché actualizan inmutablemente y conservan referencias intactas", () => {
  const products = [baseProduct, secondProduct];
  const reservations = [baseReservation, secondReservation];

  const updatedProfile = applyProfileUpdate(
    { name: "Tienda A", owner: "Sofía" },
    { name: "Tienda B", owner: "Sofía" },
  );
  assert.deepEqual(updatedProfile, { name: "Tienda B", owner: "Sofía" });

  const withAdded = applyProductCreate(products, {
    ...secondProduct,
    id: "p3",
  });
  assert.equal(withAdded.length, 3);
  assert.equal(withAdded[0], baseProduct);

  const stockUpdated = applyProductStockUpdate(products, "p1", 5);
  assert.equal(stockUpdated[0].stock, 5);
  assert.equal(stockUpdated[1], secondProduct);

  const afterDelete = applyProductDelete(products, "p2");
  assert.deepEqual(
    afterDelete.map((item) => item.id),
    ["p1"],
  );

  const created = applyReservationCreate(products, reservations, {
    ...baseReservation,
    id: "AP-000003",
    productId: "p1",
  });
  assert.equal(created.reservations[0].id, "AP-000003");
  assert.equal(created.products[0].stock, 1);
  assert.equal(created.products[1], secondProduct);

  const cancelled = applyReservationCancel(
    created.products,
    created.reservations,
    "AP-000003",
  );
  assert.equal(cancelled.reservations.length, 2);
  assert.equal(cancelled.products[0].stock, 2);

  const paid = applyPaymentRecord(reservations, "AP-000001", {
    id: "pay-2",
    amount: 30,
    date: "2026-04-05",
  });
  assert.equal(paid[0].payments.length, 2);
  assert.equal(paid[1], secondReservation);

  const delivered = applyMarkDelivered(paid, "AP-000001", "2026-04-06");
  assert.equal(delivered[0].delivered, true);
  assert.equal(delivered[0].deliveredAt, "2026-04-06");
  assert.equal(delivered[1], secondReservation);

  const initialClients = [
    { id: "c1", name: "Ana López", phone: "50370001111", createdAt: "2026-04-01" },
    { id: "c2", name: "María Pérez", phone: "50370002222", createdAt: "2026-04-02" },
  ];
  const withClient = applyClientCreate(initialClients, {
    id: "c3",
    name: "Rosa Díaz",
    phone: "50370003333",
    createdAt: "2026-04-07",
  });
  assert.equal(withClient.length, 3);
  assert.equal(withClient[0], initialClients[0]);

  const updatedClient = applyClientUpdate(withClient, reservations, {
    id: "c1",
    previousKey: "phone:50370001111",
    name: "Ana María López",
    phone: "50370009999",
  });
  assert.equal(updatedClient.clients[0].name, "Ana María López");
  assert.equal(updatedClient.clients[0].phone, "50370009999");
  assert.equal(updatedClient.clients[1], withClient[1]);
  assert.equal(updatedClient.reservations[0].client, "Ana María López");
  assert.equal(updatedClient.reservations[0].phone, "50370009999");
  assert.equal(updatedClient.reservations[1], secondReservation);
});

test("createCoalescedLoader fusiona lecturas concurrentes y libera tras finalizar o fallar", async () => {
  let calls = 0;
  let shouldFail = false;
  const load = createCoalescedLoader(async (key: string) => {
    calls += 1;
    await Promise.resolve();
    if (shouldFail) throw new Error("boom");
    return `${key}:${calls}`;
  });

  const [first, second] = await Promise.all([load("u1"), load("u1")]);
  assert.equal(calls, 1);
  assert.equal(first, "u1:1");
  assert.equal(second, "u1:1");

  const third = await load("u1");
  assert.equal(calls, 2);
  assert.equal(third, "u1:2");

  shouldFail = true;
  await assert.rejects(() => load("u1"), /boom/);
  shouldFail = false;
  const recovered = await load("u1");
  assert.equal(calls, 4);
  assert.equal(recovered, "u1:4");
});

test("QueryClient aplica invalidación dirigida sin invalidar dominios no relacionados", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
  });

  client.setQueryData(queryKeys.profile.detail(scopeA), {
    name: "Aparta Shop",
    owner: "Elena",
  });
  client.setQueryData(queryKeys.products.list(scopeA), [baseProduct]);
  client.setQueryData(queryKeys.reservations.list(scopeA), [baseReservation]);

  for (const queryKey of invalidationKeysFor(
    "reservation.recordPayment",
    scopeA,
  )) {
    await client.invalidateQueries({ queryKey, refetchType: "none" });
  }

  assert.equal(
    client.getQueryState(queryKeys.reservations.list(scopeA))?.isInvalidated,
    true,
  );
  assert.equal(
    client.getQueryState(queryKeys.products.list(scopeA))?.isInvalidated,
    false,
  );
  assert.equal(
    client.getQueryState(queryKeys.profile.detail(scopeA))?.isInvalidated,
    false,
  );

  client.clear();
});

test("una lectura posterior a una escritura no reutiliza la que ya estaba en curso", async () => {
  const pending: ((value: string) => void)[] = [];
  const load = createCoalescedLoader(
    (_key: string) =>
      new Promise<string>((resolve) => {
        pending.push(resolve);
      }),
  );

  const beforeWrite = load("u1");
  load.forget("u1");
  const afterWrite = load("u1");
  assert.equal(pending.length, 2);

  pending[0]("anterior");
  assert.equal(await beforeWrite, "anterior");
  assert.equal(load("u1"), afterWrite);

  pending[1]("actual");
  assert.equal(await afterWrite, "actual");
});

function startWrite(client: QueryClient, kind: MutationKind) {
  let finish = () => {};
  const response = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const sent = { started: false };
  const done = client
    .getMutationCache()
    .build(client, {
      ...writeOptions(kind, scopeA),
      mutationFn: () => {
        sent.started = true;
        return response;
      },
      onSettled: () => invalidateTargets(client, kind, scopeA),
    })
    .execute(undefined);
  return { finish, done, sent };
}

function clientWithStore() {
  const client = new QueryClient();
  client.setQueryData(queryKeys.products.list(scopeA), [baseProduct]);
  client.setQueryData(queryKeys.reservations.list(scopeA), [baseReservation]);
  const isInvalidated = (domain: "products" | "reservations") =>
    client.getQueryState(queryKeys[domain].list(scopeA))?.isInvalidated;
  return { client, isInvalidated };
}

test("las escrituras se envían en orden y un dominio se recarga tras la última que lo toca", async () => {
  const { client, isInvalidated } = clientWithStore();
  const first = startWrite(client, "product.updateStock");
  const second = startWrite(client, "product.updateStock");
  await new Promise((resolve) => setTimeout(resolve));
  assert.equal(first.sent.started, true);
  assert.equal(second.sent.started, false);

  first.finish();
  await first.done;
  assert.equal(isInvalidated("products"), false);

  second.finish();
  await second.done;
  assert.equal(second.sent.started, true);
  assert.equal(isInvalidated("products"), true);
  assert.equal(isInvalidated("reservations"), false);
  client.clear();
});

test("una escritura pendiente en otro dominio no pospone la recarga", async () => {
  const { client, isInvalidated } = clientWithStore();
  const cancel = startWrite(client, "reservation.cancel");
  const stock = startWrite(client, "product.updateStock");

  cancel.finish();
  await cancel.done;
  assert.equal(isInvalidated("reservations"), true);
  assert.equal(isInvalidated("products"), false);

  stock.finish();
  await stock.done;
  assert.equal(isInvalidated("products"), true);
  client.clear();
});
