import { isIsoDate } from "../utils/dates.ts";
import { parseAmount, parseStock } from "../utils/numbers.ts";
import { cleanName, count, money } from "../utils/format.ts";
import { isValidPhone, storedPhone } from "../utils/phone.ts";
import {
  CATEGORY_MAX,
  PERSON_NAME_MAX,
  PRICE_MAX,
  PRODUCT_IMAGES_MAX,
  PRODUCT_NAME_MAX,
  STOCK_MAX,
  STORE_NAME_MAX,
} from "./limits.ts";
import { DEFAULT_CATEGORY, normalizeProductImages } from "./products.ts";
import { balance } from "./reservations.ts";
import type { Product, ProductIndex, Reservation, Result } from "./types.ts";

const fail = (error: string) => ({ ok: false, error }) as const;
const pass = <T>(value: T) => ({ ok: true, value }) as const;

export type ProductInput = {
  name: string;
  price: string;
  category: string;
  image: string;
  images?: string[];
  stock?: string;
};

export type ValidProduct = Omit<Product, "id">;

const tooLong = (value: string, max: number) => Array.from(value).length > max;
const tooShort = (value: string, min: number) => Array.from(value).length < min;

const PRICE_TOO_HIGH = `El precio no puede superar ${money(PRICE_MAX)}.`;
const STOCK_TOO_HIGH = `La cantidad disponible no puede superar ${count(STOCK_MAX)}.`;
const PHONE_INVALID =
  "Escribe un número de WhatsApp válido (incluyendo código de país) o déjalo vacío.";
const CLIENT_PHONE_REQUIRED = "Escribe el número de teléfono del cliente.";
const CLIENT_PHONE_INVALID =
  "Escribe un número de WhatsApp válido (incluyendo código de país).";
const CLIENT_PHONE_DUPLICATE =
  "Ya existe un cliente registrado con este número de teléfono.";
const CLIENT_PHONE_DUPLICATE_OTHER =
  "Ya existe otro cliente con este número de teléfono.";

function resolveProductImages(input: ProductInput): {
  rawCount: number;
  normalized: string[];
} {
  const source =
    input.images !== undefined
      ? input.images
      : input.image
        ? [input.image]
        : [];
  const nonEmpty = source.map((uri) => uri.trim()).filter(Boolean);
  const uniqueCount = new Set(nonEmpty).size;
  return {
    rawCount: uniqueCount,
    normalized: normalizeProductImages(nonEmpty, PRODUCT_IMAGES_MAX),
  };
}

export function validateProduct(input: ProductInput): Result<ValidProduct> {
  const name = input.name.trim();
  const price = parseAmount(input.price);
  const stock = parseStock(input.stock);
  const { rawCount, normalized } = resolveProductImages(input);
  if (!name) return fail("Escribe el nombre del producto.");
  if (tooShort(name, 2))
    return fail("El nombre debe tener al menos 2 caracteres.");
  if (tooLong(name, PRODUCT_NAME_MAX))
    return fail(`Usa máximo ${PRODUCT_NAME_MAX} caracteres en el nombre.`);
  if (tooLong(input.category.trim(), CATEGORY_MAX))
    return fail(`Usa máximo ${CATEGORY_MAX} caracteres en la categoría.`);
  if (!(price > 0)) return fail("Escribe un precio mayor a cero.");
  if (price > PRICE_MAX) return fail(PRICE_TOO_HIGH);
  if (!(stock >= 1))
    return fail("Escribe una cantidad disponible de al menos 1.");
  if (stock > STOCK_MAX) return fail(STOCK_TOO_HIGH);
  if (normalized.length === 0)
    return fail("Elige una foto de la galería o toma una foto del producto.");
  if (rawCount > PRODUCT_IMAGES_MAX)
    return fail(`Puedes agregar máximo ${PRODUCT_IMAGES_MAX} fotos por producto.`);
  return pass({
    name,
    price,
    category: input.category.trim() || DEFAULT_CATEGORY,
    image: normalized[0],
    ...(normalized.length > 1 ? { images: normalized } : {}),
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
  if (tooShort(client, 2))
    return fail("El nombre debe tener al menos 2 caracteres.");
  if (tooLong(client, PERSON_NAME_MAX))
    return fail(`Usa máximo ${PERSON_NAME_MAX} caracteres en el nombre.`);
  if (product.stock <= 0)
    return fail("Este producto ya no tiene unidades disponibles.");
  if (!(deposit >= 0) || deposit > product.price)
    return fail("El abono debe estar entre $0 y el precio del producto.");
  if (input.due && (!isIsoDate(input.due) || input.due < today))
    return fail("Elige una fecha de entrega a partir de hoy.");
  if (input.phone && !isValidPhone(input.phone))
    return fail(PHONE_INVALID);
  return pass({
    client,
    phone: storedPhone(input.phone),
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
  category?: string;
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

export type ClientInput = {
  name: string;
  phone: string;
};

export type ValidClient = {
  name: string;
  phone: string;
};

export type ClientFieldErrors = {
  name?: string;
  phone?: string;
};

export function validateClientFields(
  input: ClientInput,
  existingPhones: ReadonlySet<string>,
  currentPhone?: string,
): ClientFieldErrors {
  const errors: ClientFieldErrors = {};
  const name = cleanName(input.name);
  if (!name) errors.name = "Escribe el nombre del cliente.";
  else if (tooShort(name, 2))
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  else if (tooLong(name, PERSON_NAME_MAX))
    errors.name = `Usa máximo ${PERSON_NAME_MAX} caracteres.`;

  const trimmedPhone = input.phone.trim();
  const normalizedCurrent = currentPhone ? storedPhone(currentPhone) : "";
  if (!trimmedPhone) {
    errors.phone = CLIENT_PHONE_REQUIRED;
  } else if (!isValidPhone(trimmedPhone)) {
    errors.phone = CLIENT_PHONE_INVALID;
  } else {
    const normalized = storedPhone(trimmedPhone);
    if (!normalized) {
      errors.phone = CLIENT_PHONE_INVALID;
    } else if (
      existingPhones.has(normalized) &&
      normalized !== normalizedCurrent
    ) {
      errors.phone = normalizedCurrent
        ? CLIENT_PHONE_DUPLICATE_OTHER
        : CLIENT_PHONE_DUPLICATE;
    }
  }
  return errors;
}

export function validateClient(
  input: ClientInput,
  existingPhones: ReadonlySet<string>,
  currentPhone?: string,
): Result<ValidClient> {
  const errors = validateClientFields(input, existingPhones, currentPhone);
  const firstError = errors.name ?? errors.phone;
  if (firstError) return fail(firstError);
  return pass({
    name: cleanName(input.name),
    phone: storedPhone(input.phone),
  });
}

export function hasFieldErrors(
  errors: Record<string, string | undefined>,
): boolean {
  return Object.values(errors).some(Boolean);
}

export function firstFieldError<T extends Record<string, string | undefined>>(
  errors: T,
  order?: readonly (keyof T)[],
): string | undefined {
  const keys = order ?? (Object.keys(errors) as (keyof T)[]);
  for (const key of keys) {
    const message = errors[key];
    if (message) return message;
  }
  return undefined;
}

export function validateProductFields(input: ProductInput): ProductFieldErrors {
  const errors: ProductFieldErrors = {};
  const name = input.name.trim();
  const price = parseAmount(input.price);
  const stock = parseStock(input.stock);
  if (!name) errors.name = "Escribe el nombre del producto.";
  else if (tooShort(name, 2))
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  else if (tooLong(name, PRODUCT_NAME_MAX))
    errors.name = `Usa máximo ${PRODUCT_NAME_MAX} caracteres.`;
  if (!input.price.trim()) errors.price = "Escribe el precio de venta.";
  else if (!(price > 0)) errors.price = "Escribe un precio mayor a cero.";
  else if (price > PRICE_MAX) errors.price = PRICE_TOO_HIGH;
  if (tooLong(input.category.trim(), CATEGORY_MAX))
    errors.category = `Usa máximo ${CATEGORY_MAX} caracteres en la categoría.`;
  const { rawCount, normalized } = resolveProductImages(input);
  if (!(stock >= 1))
    errors.stock = "Escribe una cantidad disponible de al menos 1.";
  else if (stock > STOCK_MAX) errors.stock = STOCK_TOO_HIGH;
  if (normalized.length === 0)
    errors.image =
      "Elige una foto de la galería o toma una foto del producto.";
  else if (rawCount > PRODUCT_IMAGES_MAX)
    errors.image = `Puedes agregar máximo ${PRODUCT_IMAGES_MAX} fotos por producto.`;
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
  else if (tooShort(client, 2))
    errors.client = "El nombre debe tener al menos 2 caracteres.";
  else if (tooLong(client, PERSON_NAME_MAX))
    errors.client = `Usa máximo ${PERSON_NAME_MAX} caracteres.`;
  if (!product) errors.productId = "Elige un producto del catálogo.";
  else if (product.stock <= 0)
    errors.productId = "Este producto ya no tiene unidades disponibles.";
  if (input.phone && !isValidPhone(input.phone))
    errors.phone = PHONE_INVALID;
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
  if (tooLong(owner, PERSON_NAME_MAX))
    return fail(`Usa máximo ${PERSON_NAME_MAX} caracteres en tu nombre.`);
  if (tooLong(name, STORE_NAME_MAX))
    return fail(`Usa máximo ${STORE_NAME_MAX} caracteres en el nombre del negocio.`);
  return pass({ owner, name });
}
