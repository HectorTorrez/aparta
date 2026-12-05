import assert from "node:assert/strict";
import test from "node:test";
import {
  clientProfiles,
  clientStatusLine,
  filterClients,
  filterProfiles,
  findClientProfile,
  splitByBalance,
  summarizeClients,
} from "../src/domain/clients.ts";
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
      client: "  ana  ",
      phone: "50370000002",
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
    key: "ana|50370000002",
    name: "Ana",
    phone: "50370000002",
    pending: 50.3,
    reservationId: "AP-2",
    reservationCount: 2,
  });
  assert.equal(clients[1].name, "Luis");
});

test("dos clientes con el mismo nombre y distinto teléfono se listan por separado", () => {
  const clients = summarizeClients([
    reservation({ id: "AP-2", client: "María José", phone: "50370000001" }),
    reservation({ id: "AP-1", client: "María José", phone: "50370000002" }),
  ]);
  assert.equal(clients.length, 2);
  assert.notEqual(clients[0].key, clients[1].key);
});

test("el nombre del cliente se muestra sin espacios de más", () => {
  const [client] = summarizeClients([
    reservation({ client: "  carlos   lópez ", phone: "50370000003" }),
  ]);
  assert.equal(client.name, "carlos lópez");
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

test("el perfil de una clienta junta sus apartados, saldo y vencidos", () => {
  const items = [
    reservation({
      id: "AP-1",
      client: "Ana",
      phone: "50370000002",
      total: 100,
      payments: [{ id: "p1", amount: 40, date: "2026-10-01" }],
      date: "2026-10-01",
      due: "2026-11-01",
      delivered: false,
    }),
    reservation({
      id: "AP-2",
      client: "Ana",
      phone: "50370000002",
      total: 50,
      payments: [{ id: "p2", amount: 50, date: "2026-11-05" }],
      date: "2026-11-05",
      due: "2026-12-20",
      delivered: false,
    }),
    reservation({
      id: "AP-3",
      client: "Luis",
      phone: "",
      total: 10,
      payments: [{ id: "p3", amount: 10, date: "2026-11-05" }],
      date: "2026-11-05",
      due: "",
      delivered: true,
    }),
  ];
  const profiles = clientProfiles(items, "2026-11-20");
  assert.deepEqual(
    profiles.map((profile) => profile.name),
    ["Ana", "Luis"],
  );
  const [ana] = profiles;
  assert.deepEqual(
    ana.reservations.map((item) => item.id),
    ["AP-2", "AP-1"],
  );
  assert.equal(ana.owed, 60);
  assert.equal(ana.paid, 90);
  assert.equal(ana.activeCount, 1);
  assert.equal(ana.overdueCount, 1);
  assert.equal(ana.nextDue, "2026-11-01");
  assert.equal(ana.since, "2026-10-01");
  assert.equal(findClientProfile(items, ana.key, "2026-11-20")?.owed, 60);
  assert.equal(findClientProfile(items, "nadie|", "2026-11-20"), undefined);
  const { withBalance, settled } = splitByBalance(profiles);
  assert.deepEqual(withBalance.map((profile) => profile.name), ["Ana"]);
  assert.deepEqual(settled.map((profile) => profile.name), ["Luis"]);
  assert.deepEqual(
    filterProfiles(profiles, "luis").map((profile) => profile.name),
    ["Luis"],
  );
});

test("la línea de estado prioriza vencidos, luego entregas y luego compras", () => {
  const items = [
    reservation({
      id: "AP-1",
      client: "Ana",
      phone: "1",
      total: 100,
      payments: [],
      date: "2026-10-01",
      due: "2026-12-20",
      delivered: false,
    }),
    reservation({
      id: "AP-2",
      client: "Bea",
      phone: "2",
      total: 100,
      payments: [],
      date: "2026-10-01",
      due: "2026-11-01",
      delivered: false,
    }),
    reservation({
      id: "AP-3",
      client: "Cris",
      phone: "3",
      total: 10,
      payments: [{ id: "p", amount: 10, date: "2026-10-01" }],
      date: "2026-10-01",
      due: "",
      delivered: true,
    }),
  ];
  const lines = Object.fromEntries(
    clientProfiles(items, "2026-11-20").map((profile) => [
      profile.name,
      clientStatusLine(profile, 2026),
    ]),
  );
  assert.deepEqual(lines.Bea, { text: "1 apartado vencido", overdue: true });
  assert.equal(lines.Ana.overdue, false);
  assert.match(lines.Ana.text, /^1 apartado · entrega 20 dic/);
  assert.deepEqual(lines.Cris, { text: "1 compra", overdue: false });
});
