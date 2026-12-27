export type StoreBrand = {
  logoUrl: string;
  color: string;
  message: string;
};

export const BRAND_MESSAGE_MAX = 160;

export const DEFAULT_RECEIPT_COLOR = "#17171A";

export const BRAND_COLORS = [
  { value: "", label: "Tinta Aparta" },
  { value: "#144A3A", label: "Bosque" },
  { value: "#2C3E50", label: "Azul noche" },
  { value: "#5B342E", label: "Terracota" },
  { value: "#3D3252", label: "Uva" },
  { value: "#5A4624", label: "Café" },
  { value: "#1F4E5F", label: "Petróleo" },
] as const;

export const receiptColor = (color: string) => color || DEFAULT_RECEIPT_COLOR;

export const isSameBrand = (left: StoreBrand, right: StoreBrand) =>
  left.logoUrl === right.logoUrl &&
  left.color === right.color &&
  left.message === right.message;
