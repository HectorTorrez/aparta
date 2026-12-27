import assert from "node:assert/strict";
import test from "node:test";
import type { Reservation } from "../src/domain/types.ts";
import { buildWhatsAppReminder, whatsAppUrl } from "../src/domain/whatsapp.ts";

const reservation: Reservation = {
  id: "AP-1",
  client: "Lucía Pérez",
  phone: "50370001234",
  productId: "p1",
  total: 60,
  payments: [{ id: "a", amount: 20, date: "2026-07-01" }],
  date: "2026-07-01",
  due: "",
};

test("el recordatorio de WhatsApp incluye lo abonado y lo pendiente", () => {
  const text = buildWhatsAppReminder("Tienda Aurora", reservation);
  assert.match(text, /abonado \$20\.00/);
  assert.match(text, /pendiente es \$40\.00/);
});

test("el enlace de WhatsApp codifica el texto y rechaza teléfonos inválidos", () => {
  assert.equal(
    whatsAppUrl("50370001234", "Hola & adiós"),
    "https://wa.me/50370001234?text=Hola%20%26%20adi%C3%B3s",
  );
  assert.equal(whatsAppUrl("", "Hola"), null);
});
