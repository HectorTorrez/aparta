import { linkOptions } from "@tanstack/react-router";
import {
  BarChart3,
  LayoutDashboard,
  ReceiptText,
  ShoppingBag,
  UsersRound,
} from "lucide-react";

export const MAIN_LINKS = [
  {
    link: linkOptions({ to: "/resumen" }),
    label: "Resumen",
    icon: LayoutDashboard,
  },
  {
    link: linkOptions({ to: "/apartados" }),
    label: "Apartados",
    icon: ReceiptText,
  },
  {
    link: linkOptions({ to: "/productos" }),
    label: "Productos",
    icon: ShoppingBag,
  },
  {
    link: linkOptions({ to: "/clientes" }),
    label: "Clientes",
    icon: UsersRound,
  },
  {
    link: linkOptions({ to: "/reportes" }),
    label: "Reportes",
    icon: BarChart3,
  },
];
