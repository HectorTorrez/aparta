import { count } from "../utils/format.ts";
import { containsSearch, normalizeSearch } from "../utils/search.ts";
import { PRODUCT_IMAGES_MAX } from "./limits.ts";
import type { Product, ProductIndex } from "./types.ts";

export function normalizeProductImages(
  images: readonly string[],
  limit = PRODUCT_IMAGES_MAX,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of images) {
    const uri = raw.trim();
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    result.push(uri);
    if (result.length >= limit) break;
  }
  return result;
}

export function productImages(
  product?: Pick<Product, "image" | "images">,
): string[] {
  if (!product) return [];
  const raw: string[] = [];
  if (product.images?.length) raw.push(...product.images);
  if (product.image) raw.unshift(product.image);
  return normalizeProductImages(raw);
}

export const indexProducts = (products: readonly Product[]): ProductIndex =>
  new Map(products.map((product) => [product.id, product]));

export const DEFAULT_CATEGORY = "Otros";
export const ALL_CATEGORIES = "Todas";

export const categoryOf = (product: Pick<Product, "category">) =>
  product.category.trim() || DEFAULT_CATEGORY;

export function isCategorySelected(
  current: string,
  candidate: string,
): boolean {
  return current.trim().toLowerCase() === candidate.trim().toLowerCase();
}

export function toggleCategorySelection(
  current: string,
  candidate: string,
): string {
  return isCategorySelected(current, candidate) ? "" : candidate;
}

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
    return !needle || containsSearch(productSearchKey(product), needle);
  });
}

export const AVAILABILITY_FILTERS = ["Todos", "Disponibles", "Agotados"] as const;

export type AvailabilityFilter = (typeof AVAILABILITY_FILTERS)[number];

export function filterByAvailability(
  products: readonly Product[],
  filter: AvailabilityFilter,
): Product[] {
  if (filter === "Disponibles")
    return products.filter((product) => product.stock > 0);
  if (filter === "Agotados")
    return products.filter((product) => product.stock <= 0);
  return [...products];
}

export function countByAvailability(
  products: readonly Product[],
): Record<AvailabilityFilter, number> {
  let available = 0;
  for (const product of products) if (product.stock > 0) available += 1;
  return {
    Todos: products.length,
    Disponibles: available,
    Agotados: products.length - available,
  };
}
