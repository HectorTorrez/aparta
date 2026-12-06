import type { IconName } from "./ui";

export const TAB_ITEMS: Record<
  string,
  { label: string; icon: IconName; activeIcon: IconName }
> = {
  "(home)": { label: "Hoy", icon: "sunny-outline", activeIcon: "sunny" },
  apartados: { label: "Apartados", icon: "wallet-outline", activeIcon: "wallet" },
  productos: { label: "Catálogo", icon: "bag-outline", activeIcon: "bag" },
  clientes: { label: "Clientes", icon: "people-outline", activeIcon: "people" },
  reportes: {
    label: "Reportes",
    icon: "bar-chart-outline",
    activeIcon: "bar-chart",
  },
};
