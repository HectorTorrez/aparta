export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  images?: string[];
  stock: number;
};

export type Payment = { id: string; amount: number; date: string };

export type Reservation = {
  id: string;
  client: string;
  phone: string;
  productId: string;
  total: number;
  payments: Payment[];
  date: string;
  due: string;
  delivered?: boolean;
  deliveredAt?: string;
};

export type Client = {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
};

export type Store = {
  name: string;
  owner: string;
  clients: Client[];
  products: Product[];
  reservations: Reservation[];
};

export type ProductIndex = ReadonlyMap<string, Product>;

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
