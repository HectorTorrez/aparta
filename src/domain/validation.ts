import { isIsoDate } from "../utils/dates.ts";
import { parseAmount, parseStock } from "../utils/numbers.ts";
import { cleanName, money } from "../utils/format.ts";
import { storedSalvadorPhone } from "../utils/phone.ts";
import {
  CATEGORY_MAX,
  PERSON_NAME_MAX,
  PRICE_MAX,
  PRODUCT_NAME_MAX,
  STORE_NAME_MAX,
} from "./limits.ts";
import { DEFAULT_CATEGORY } from "./products.ts";
import { balance } from "./reservations.ts";
import type { Product, ProductIndex, Reservation, Result } from "./types.ts";

const fail = (error: string) => ({ ok: false, error }) as const;
const pass = <T>(value: T) => ({ ok: true, value }) as const;

export type ProductInput = {
  name: string;
  price: string;
  category: string;
  image: string;
  stock?: string;
};

export type ValidProduct = Omit<Product, "id">;

const tooLong = (value: string, max: number) => Array.from(value).length > max;

const PRICE_TOO_HIGH = `El precio no puede superar ${money(PRICE_MAX)}.`;

export function validateProduct(input: ProductInput): Result<ValidProduct> {
  const name = input.name.trim();
  const price = parseAmount(input.price);
  const stock = parseStock(input.stock);
  if (!name) return fail("Escribe el nombre del producto.");
  if (tooLong(name, PRODUCT_NAME_MAX))
    return fail(`Usa máximo ${PRODUCT_NAME_MAX} caracteres en el nombre.`);
  if (tooLong(input.category.trim(), CATEGORY_MAX))
    return fail(`Usa máximo ${CATEGORY_MAX} caracteres en la categoría.`);
  if (!(price > 0)) return fail("Escribe un precio mayor a cero.");
  if (price > PRICE_MAX) return fail(PRICE_TOO_HIGH);
  if (!(stock >= 1))
    return fail("Escribe una cantidad disponible de al menos 1.");
  if (!input.image)
    return fail("Elige una foto de la galería o toma una foto del producto.");
  return pass({
    name,
    price,
    category: input.category.trim() || DEFAULT_CATEGORY,
    image: input.image,
    stock,
  });
}

export type ReservationInput = {
  client: string;
  phone: string;
  productId: string;
  deposit: string;
  due: string;
};

export type ValidReservation = {
  client: string;
  phone: string;
  product: Product;
  deposit: number;
  due: string;
};

export function validateReservation(
  input: ReservationInput,
  products: ProductIndex,
  today: string,
): Result<ValidReservation> {
  const client = cleanName(input.client);
  const product = products.get(input.productId);
  const deposit = input.deposit.trim() ? parseAmount(input.deposit) : 0;
  if (!client || !product)
    return fail("Escribe el nombre del cliente y elige un producto.");
  if (tooLong(client, PERSON_NAME_MAX))
    return fail(`Usa máximo ${PERSON_NAME_MAX} caracteres en el nombre.`);
  if (product.stock <= 0)
    return fail("Este producto ya no tiene unidades disponibles.");
  if (!(deposit >= 0) || deposit > product.price)
    return fail("El abono debe estar entre $0 y el precio del producto.");
  if (input.due && (!isIsoDate(input.due) || input.due < today))
    return fail("Elige una fecha de entrega a partir de hoy.");
  if (input.phone && input.phone.length !== 8)
    return fail("Escribe los 8 dígitos del teléfono o deja el campo vacío.");
  return pass({
    client,
    phone: storedSalvadorPhone(input.phone),
    product,
    deposit,
    due: input.due,
  });
}

export function validatePayment(
  input: string,
  reservation: Reservation,
): Result<number> {
  const amount = parseAmount(input);
  if (!(amount > 0) || amount > balance(reservation))
    return fail(
      "Ingresa un monto mayor a cero y menor o igual al saldo pendiente.",
    );
  return pass(amount);
}

export type ProductFieldErrors = {
  name?: string;
  price?: string;
  stock?: string;
  image?: string;
};

export type ReservationFieldErrors = {
  client?: string;
  phone?: string;
  productId?: string;
  deposit?: string;
  due?: string;
};

export type ProfileFieldErrors = {
  owner?: string;
  name?: string;
};

export function hasFieldErrors(
  errors: Record<string, string | undefined>,
): boolean {
  return Object.values(errors).some(Boolean);
}

export function validateProductFields(input: ProductInput): ProductFieldErrors {
  const errors: ProductFieldErrors = {};
  const name = input.name.trim();
  const price = parseAmount(input.price);
  const stock = parseStock(input.stock);
  if (!name) errors.name = "Escribe el nombre del producto.";
  else if (name.length < 2)
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  else if (tooLong(name, PRODUCT_NAME_MAX))
    errors.name = `Usa máximo ${PRODUCT_NAME_MAX} caracteres.`;
  if (!input.price.trim()) errors.price = "Escribe el precio de venta.";
  else if (!(price > 0)) errors.price = "Escribe un precio mayor a cero.";
  else if (price > PRICE_MAX) errors.price = PRICE_TOO_HIGH;
  if (!(stock >= 1))
    errors.stock = "Escribe una cantidad disponible de al menos 1.";
  if (!input.image)
    errors.image =
      "Elige una foto de la galería o toma una foto del producto.";
  return errors;
}

export function validateReservationFields(
  input: ReservationInput,
  products: ProductIndex,
  today: string,
): ReservationFieldErrors {
  const errors: ReservationFieldErrors = {};
  const client = cleanName(input.client);
  const product = products.get(input.productId);
  if (!client) errors.client = "Escribe el nombre del cliente.";
  else if (client.length < 2)
    errors.client = "El nombre debe tener al menos 2 caracteres.";
  else if (tooLong(client, PERSON_NAME_MAX))
    errors.client = `Usa máximo ${PERSON_NAME_MAX} caracteres.`;
  if (!product) errors.productId = "Elige un producto del catálogo.";
  else if (product.stock <= 0)
    errors.productId = "Este producto ya no tiene unidades disponibles.";
  if (input.phone && input.phone.length !== 8)
    errors.phone = "Escribe los 8 dígitos del teléfono o deja el campo vacío.";
  if (input.deposit.trim()) {
    const deposit = parseAmount(input.deposit);
    if (!(deposit >= 0))
      errors.deposit = "Escribe un monto válido (ej. 10.00).";
    else if (product && deposit > product.price)
      errors.deposit = "El abono no puede superar el precio del producto.";
  }
  if (input.due && (!isIsoDate(input.due) || input.due < today))
    errors.due = "Elige una fecha de entrega a partir de hoy.";
  return errors;
}

export function validatePaymentField(
  input: string,
  reservation: Reservation,
): string | undefined {
  if (!input.trim()) return "Ingresa el monto del abono.";
  const result = validatePayment(input, reservation);
  return result.ok ? undefined : result.error;
}

export function validateProfileFields(input: ProfileInput): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  if (!input.owner.trim()) errors.owner = "Escribe tu nombre.";
  else if (tooLong(input.owner.trim(), PERSON_NAME_MAX))
    errors.owner = `Usa máximo ${PERSON_NAME_MAX} caracteres.`;
  if (!input.name.trim()) errors.name = "Escribe el nombre de tu negocio.";
  else if (tooLong(input.name.trim(), STORE_NAME_MAX))
    errors.name = `Usa máximo ${STORE_NAME_MAX} caracteres.`;
  return errors;
}

export type ProfileInput = { owner: string; name: string };

export function validateProfile(input: ProfileInput): Result<ProfileInput> {
  const owner = input.owner.trim();
  const name = input.name.trim();
  if (!owner || !name) return fail("Completa ambos nombres.");
  if (tooLong(owner, PERSON_NAME_MAX) || tooLong(name, STORE_NAME_MAX))
    return fail(`Usa máximo ${PERSON_NAME_MAX} caracteres en cada nombre.`);
  return pass({ owner, name });
}
