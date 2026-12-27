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

export const PANEL_WEEKS = [
  { label: "Sem 1", ratio: 0.42 },
  { label: "Sem 2", ratio: 0.66 },
  { label: "Sem 3", ratio: 0.51 },
  { label: "Sem 4", ratio: 0.94 },
];

export const PANEL_NOTES = [
  { title: "Cuánto te deben", body: "El total por cobrar suma todos los apartados abiertos." },
  { title: "Qué falta entregar", body: "Lo que ya está pagado aparece primero." },
  { title: "A quién recordarle", body: "Cada cobro vencido trae listo el mensaje de WhatsApp." },
];

export const QUESTIONS = [
  { question: "¿Pro se renueva solo?", answer: "No. Pagas un mes o un año. Al terminar vuelves al plan gratis y conservas tus datos." },
  { question: "¿Cómo se paga?", answer: "Con tarjeta de crédito o débito, en la página de Wompi. Aparta no recibe los datos de tu tarjeta." },
  { question: "¿Puedo probar Pro antes de pagar?", answer: `Sí, ${PRO_PRICING.trialDays} días y sin tarjeta.` },
  { question: "¿Sirve la cuenta que uso en el teléfono?", answer: "Sí. Entra con el mismo correo y verás los mismos apartados." },
  { question: "¿Mi cliente tiene que instalar algo?", answer: "No. Recibe un enlace por WhatsApp y consulta su saldo en el navegador." },
];

export const SAMPLE_BRAND = {
  logoUrl: "",
  color: "#144A3A",
  message: "Entregamos de lunes a sábado en el centro.",
};
