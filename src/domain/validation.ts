import { isIsoDate } from "../utils/dates.ts";
import { parseAmount } from "../utils/numbers.ts";
import { storedSalvadorPhone } from "../utils/phone.ts";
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
};

export type ValidProduct = Omit<Product, "id" | "stock">;

export function validateProduct(input: ProductInput): Result<ValidProduct> {
  const name = input.name.trim();
  const price = parseAmount(input.price);
  if (!name) return fail("Escribe el nombre del producto.");
  if (!(price > 0)) return fail("Escribe un precio mayor a cero.");
  if (!input.image)
    return fail("Elige una foto de la galería o toma una foto del producto.");
  return pass({
    name,
    price,
    category: input.category.trim() || DEFAULT_CATEGORY,
    image: input.image,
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
  const client = input.client.trim();
  const product = products.get(input.productId);
  const deposit = input.deposit.trim() ? parseAmount(input.deposit) : 0;
  if (!client || !product)
    return fail("Escribe el nombre del cliente y elige un producto.");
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

export type ProfileInput = { owner: string; name: string };

export function validateProfile(input: ProfileInput): Result<ProfileInput> {
  const owner = input.owner.trim();
  const name = input.name.trim();
  if (!owner || !name) return fail("Completa ambos nombres.");
  return pass({ owner, name });
}
