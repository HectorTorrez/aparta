import assert from "node:assert/strict";
import test from "node:test";
import { filterClients, summarizeClients } from "../src/domain/clients.ts";
import { initialStore } from "../src/domain/seed.ts";
import type { Reservation } from "../src/domain/types.ts";

const reservation = (overrides: Partial<Reservation>): Reservation => ({
  ...initialStore.reservations[0],
  ...overrides,
});

test("un cliente con varios apartados aparece una vez con la suma de sus saldos", () => {
  const clients = summarizeClients([
    reservation({
      id: "AP-2",
      client: "Ana",
      phone: "50370000002",
      total: 30.1,
      payments: [],
    }),
    reservation({
      id: "AP-1",
      client: "Ana",
      phone: "50370000001",
      total: 20.2,
      payments: [],
    }),
    reservation({
      id: "AP-0",
      client: "Luis",
      phone: "",
      total: 10,
      payments: [],
    }),
  ]);
  assert.equal(clients.length, 2);
  assert.deepEqual(clients[0], {
    name: "Ana",
    phone: "50370000002",
    pending: 50.3,
    reservationId: "AP-2",
    reservationCount: 2,
  });
  assert.equal(clients[1].name, "Luis");
});

test("el directorio de ejemplo lista a cada cliente con su saldo", () => {
  const clients = summarizeClients(initialStore.reservations);
  assert.equal(clients.length, 6);
  assert.equal(
    clients.find((client) => client.name === "Ana Martínez")?.pending,
    0,
  );
  assert.equal(
    clients.find((client) => client.name === "María Fernández")?.pending,
    60,
  );
});

test("buscar clientes ignora acentos y devuelve todo sin consulta", () => {
  const clients = summarizeClients(initialStore.reservations);
  assert.equal(filterClients(clients, ""), clients);
  assert.deepEqual(
    filterClients(clients, "lucia").map((client) => client.name),
    ["Lucía Pérez"],
  );
  assert.deepEqual(filterClients(clients, "zzz"), []);
});
