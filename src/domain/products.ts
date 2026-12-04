import { count } from "../utils/format.ts";
import { normalizeSearch } from "../utils/search.ts";
import type { Product, ProductIndex } from "./types.ts";

export const indexProducts = (products: readonly Product[]): ProductIndex =>
  new Map(products.map((product) => [product.id, product]));

export const DEFAULT_CATEGORY = "Otros";
export const ALL_CATEGORIES = "Todas";

export const categoryOf = (product: Pick<Product, "category">) =>
  product.category.trim() || DEFAULT_CATEGORY;

const productSearchKeys = new WeakMap<Product, string>();

function productSearchKey(product: Product) {
  const cached = productSearchKeys.get(product);
  if (cached !== undefined) return cached;
  const key = normalizeSearch(`${product.name} ${product.category}`);
  productSearchKeys.set(product, key);
  return key;
}

export function productCategories(products: readonly Product[]): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const product of products) {
    const category = categoryOf(product);
    if (!seen.has(category)) {
      seen.add(category);
      categories.push(category);
    }
  }
  return categories;
}

export function availableProducts(products: readonly Product[]): Product[] {
  return products.filter((product) => product.stock > 0);
}

export function stockLabel(stock: number): string {
  if (stock <= 0) return "Agotado";
  if (stock === 1) return "Pieza única";
  return `${count(stock)} disponibles`;
}

export function filterProducts(
  products: readonly Product[],
  query: string,
  category: string = ALL_CATEGORIES,
): Product[] {
  const needle = normalizeSearch(query);
  const filterByCategory = Boolean(category && category !== ALL_CATEGORIES);
  if (!needle && !filterByCategory) return [...products];
  return products.filter((product) => {
    if (filterByCategory && categoryOf(product) !== category) return false;
    return !needle || productSearchKey(product).includes(needle);
  });
}
