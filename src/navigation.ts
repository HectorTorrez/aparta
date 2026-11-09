export type Page = "Resumen" | "Apartados" | "Productos" | "Clientes";
export const navigationItems = [
  { name: "Resumen", icon: "grid-outline" },
  { name: "Apartados", icon: "wallet-outline" },
  { name: "Productos", icon: "pricetag-outline" },
  { name: "Clientes", icon: "people-outline" },
] as const;
export type Dialog =
  | { type: "new"; productId?: string }
  | { type: "detail"; reservationId: string }
  | { type: "product" | "profile" | "help" };
export const dialogTitles = {
  new: "Un nuevo comienzo",
  detail: "Detalle del apartado",
  product: "Nuevo producto",
  profile: "Tu cuenta",
  help: "Aquí para ayudarte",
};
