import { PRO_PRICING } from "@domain/plans";

export const HERO_CARDS = [
  { client: "Lucía Pérez", product: "Sombrero de palma", owed: "$18.00", ratio: 0.4, color: "#2e2e34" },
  { client: "Ana Martínez", product: "Aretes de plata", owed: "$12.50", ratio: 0.65, color: "#45454d" },
  { client: "Sofía Méndez", product: "Bolso de cuero", owed: "$20.00", ratio: 0.7, color: "#5b5b65" },
];

export const STEPS = [
  { title: "Agrega tus productos", body: "Ponles foto, precio y cuántos tienes." },
  { title: "Aparta uno a tu cliente", body: "Anota el anticipo y la fecha de entrega. Aparta descuenta la unidad." },
  { title: "Registra cada abono", body: "El saldo se actualiza y tu cliente lo consulta desde un enlace." },
];

export const QUESTIONS = [
  { question: "¿Pro se renueva solo?", answer: "No. Pagas un mes o un año. Al terminar vuelves al plan gratis y conservas tus datos." },
  { question: "¿Cómo se paga?", answer: "Con tarjeta de crédito o débito, en la página de Wompi. Aparta no recibe los datos de tu tarjeta." },
  { question: "¿Puedo probar Pro antes de pagar?", answer: `Sí, ${PRO_PRICING.trialDays} días y sin tarjeta.` },
  { question: "¿Sirve la cuenta que uso en el teléfono?", answer: "Sí. Entra con el mismo correo y verás los mismos apartados." },
];

export const SAMPLE_BRAND = {
  logoUrl: "",
  color: "#5B342E",
  message: "Entregamos de lunes a sábado en el centro.",
};
