import { PRO_PRICING } from "@domain/plans";
import type { Product, Reservation } from "@domain/types";

export const DEMO_STORE = "Tienda Aurora";

export const DEMO_PRODUCT: Product = {
  id: "bolso",
  name: "Bolso de cuero",
  category: "Bolsos",
  price: 65,
  image: "",
  stock: 1,
};

export const DEMO_RESERVATION: Reservation = {
  id: "A-1042",
  client: "Lucía Pérez",
  phone: "",
  productId: DEMO_PRODUCT.id,
  total: DEMO_PRODUCT.price,
  payments: [
    { id: "anticipo", amount: 20, date: "2026-11-03" },
    { id: "segundo", amount: 15, date: "2026-11-17" },
    { id: "tercero", amount: 10, date: "2026-12-01" },
  ],
  date: "2026-11-03",
  due: "",
};

export const PANEL_TOTAL = 312.5;

export const PANEL_READY = [
  { client: "Carmen Rivas", detail: "Reloj clásico" },
  { client: "Ana Martínez", detail: "Aretes de plata" },
];

export const PANEL_OVERDUE = [
  { client: "Sofía Méndez", detail: "Debe $34.00 desde el 2 dic" },
  { client: "Karla Portillo", detail: "Debe $18.50 desde el 9 dic" },
];

export const QUESTIONS = [
  { question: "¿Pro se renueva solo?", answer: "No. Pagas un mes o un año. Al terminar vuelves al plan gratis y conservas tus datos." },
  { question: "¿Cómo se paga y en qué moneda?", answer: "Los precios están en dólares (USD) y se pagan con tarjeta Visa o Mastercard en la página segura de Wompi. Aparta nunca recibe los datos de tu tarjeta." },
  { question: "¿Puedo probar Pro antes de pagar?", answer: `Sí, ${PRO_PRICING.trialDays} días y sin tarjeta.` },
  { question: "¿Sirve la cuenta que uso en el teléfono?", answer: "Sí. Entra con el mismo correo y verás los mismos apartados en iPhone, Android y la web." },
  { question: "¿Mi cliente tiene que instalar algo?", answer: "No. Recibe un enlace por WhatsApp y consulta su saldo en el navegador." },
  { question: "¿Qué pasa con mis datos si dejo de usar Aparta?", answer: "Tus datos siempre son tuyos. Puedes descargar tus apartados y abonos en Excel con Pro, o eliminar tu cuenta y todos tus registros en cualquier momento desde Cuenta." },
];

export const SAMPLE_BRAND = {
  logoUrl: "",
  color: "#144A3A",
  message: "Entregamos de lunes a sábado en el centro.",
};
