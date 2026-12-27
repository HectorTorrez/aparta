import assert from "node:assert/strict";
import test from "node:test";
import { describeReservationDetail } from "../src/domain/reservationDetail.ts";
import { describeWalletCard } from "../src/domain/walletCard.ts";
import type { Product, Reservation } from "../src/domain/types.ts";

const product: Product = {
  id: "p1",
  name: "Bolso de cuero",
  category: "Bolsos",
  price: 40,
  image: "",
  stock: 1,
};

const reservation = (overrides: Partial<Reservation>): Reservation => ({
    id: "AP-1",
    client: "Lucía Pérez",
    phone: "",
    productId: "p1",
    total: 40,
    payments: [{ id: "pay-1", amount: 10, date: "2026-12-01" }],
    date: "2026-12-01",
    due: "2026-12-20",
    delivered: false,
    ...overrides,
  });

test("describeWalletCard muestra el saldo pendiente y la fecha de entrega", () => {
  const view = describeWalletCard(reservation({}), product, "2026-12-05");
  assert.equal(view.productName, "Bolso de cuero");
  assert.equal(view.owedLabel, "$30.00");
  assert.equal(view.amountCaption, "Resta");
  assert.equal(view.totalLabel, "de $40.00");
  assert.ok(view.dueLabel.startsWith("Entrega "));
  assert.equal(view.overdue, false);
});

test("describeWalletCard marca entregados y productos faltantes", () => {
  const view = describeWalletCard(
    reservation({ delivered: true }),
    undefined,
    "2026-12-05",
  );
  assert.equal(view.productName, "Producto no disponible");
  assert.equal(view.owedLabel, "Entregado");
  assert.equal(view.dueLabel, "");
});

test("describeReservationDetail elige la acción principal según el saldo", () => {
  const pending = describeReservationDetail(reservation({}), product, "2026-12-05");
  assert.equal(pending.primaryAction, "pay");
  assert.equal(pending.statusLabel, "Al corriente");
  assert.equal(pending.paidLine, "Ha pagado $10.00 de $40.00");

  const paidOff = describeReservationDetail(
    reservation({ payments: [{ id: "pay-1", amount: 40, date: "2026-12-01" }] }),
    product,
    "2026-12-05",
  );
  assert.equal(paidOff.primaryAction, "deliver");
  assert.equal(paidOff.statusLabel, "Pagado");

  const overdue = describeReservationDetail(reservation({}), product, "2026-12-25");
  assert.equal(overdue.statusLabel, "Vencido");
  assert.equal(overdue.overdue, true);

  const overdueCard = describeWalletCard(reservation({}), product, "2026-12-25");
  assert.match(overdueCard.productLine, /^Bolso de cuero, venció el 20 dic/);
  assert.equal(overdueCard.dueLabel, "");

  const delivered = describeReservationDetail(
    reservation({ delivered: true, phone: "70001234" }),
    product,
    "2026-12-05",
  );
  assert.equal(delivered.primaryAction, "none");
  assert.equal(delivered.canMessage, false);
  assert.equal(delivered.deliveryLabel, "Entregado");
});
