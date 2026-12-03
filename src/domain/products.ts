import type { Product, ProductIndex } from "./types.ts";

export const indexProducts = (products: readonly Product[]): ProductIndex =>
  new Map(products.map((product) => [product.id, product]));

export const DEFAULT_CATEGORY = "Otros";
