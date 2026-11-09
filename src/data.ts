export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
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
};
export type Store = {
  name: string;
  owner: string;
  products: Product[];
  reservations: Reservation[];
};
const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
export const money = (value: number) => currencyFormatter.format(value);
export const paid = (r: Reservation) =>
  r.payments.reduce((sum, p) => sum + p.amount, 0);
export const balance = (r: Reservation) =>
  Math.max(0, Math.round((r.total - paid(r)) * 100) / 100);
export const status = (r: Reservation) =>
  r.delivered ? "Entregado" : balance(r) === 0 ? "Completado" : "En curso";
export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&q=85`;
export const initialStore: Store = {
  name: "Mi tiendita",
  owner: "Valeria",
  products: [
    {
      id: "p1",
      name: "Nike Air Force 1",
      category: "Tenis",
      price: 120,
      stock: 8,
      image: photo("photo-1549298916-b41d501d3772"),
    },
    {
      id: "p2",
      name: "Bolso crossbody",
      category: "Accesorios",
      price: 45,
      stock: 12,
      image: photo("photo-1548036328-c9fa89d128fa"),
    },
    {
      id: "p3",
      name: "Hoodie essential",
      category: "Ropa",
      price: 55,
      stock: 6,
      image: photo("photo-1556821840-3a63f95609a7"),
    },
    {
      id: "p4",
      name: "Adidas Samba",
      category: "Tenis",
      price: 110,
      stock: 5,
      image: photo("photo-1608231387042-66d1773070a5"),
    },
    {
      id: "p5",
      name: "Camisa de lino",
      category: "Ropa",
      price: 38,
      stock: 10,
      image: photo("photo-1598033129183-c4f50c736f10"),
    },
    {
      id: "p6",
      name: "Pastel de celebración",
      category: "Postres",
      price: 65,
      stock: 4,
      image: photo("photo-1578985545062-69928b1d9587"),
    },
  ],
  reservations: [
    {
      id: "AP-1024",
      client: "María Fernández",
      phone: "50370001234",
      productId: "p1",
      total: 120,
      payments: [{ id: "a", amount: 60, date: "2026-11-06" }],
      date: "2026-11-06",
      due: "2026-11-20",
    },
    {
      id: "AP-1023",
      client: "Carlos Hernández",
      phone: "50370005678",
      productId: "p2",
      total: 45,
      payments: [{ id: "b", amount: 15, date: "2026-11-05" }],
      date: "2026-11-05",
      due: "2026-11-19",
    },
    {
      id: "AP-1022",
      client: "Ana Martínez",
      phone: "50370009012",
      productId: "p3",
      total: 55,
      payments: [{ id: "c", amount: 55, date: "2026-11-05" }],
      date: "2026-11-05",
      due: "2026-11-18",
    },
    {
      id: "AP-1021",
      client: "Diego Ramírez",
      phone: "50370003456",
      productId: "p4",
      total: 110,
      payments: [{ id: "d", amount: 40, date: "2026-11-04" }],
      date: "2026-11-04",
      due: "2026-11-18",
    },
    {
      id: "AP-1020",
      client: "Sofía López",
      phone: "50370007890",
      productId: "p5",
      total: 38,
      payments: [{ id: "e", amount: 20, date: "2026-11-03" }],
      date: "2026-11-03",
      due: "2026-11-17",
    },
    {
      id: "AP-1019",
      client: "Lucía Pérez",
      phone: "50370001122",
      productId: "p6",
      total: 65,
      payments: [{ id: "f", amount: 65, date: "2026-11-02" }],
      date: "2026-11-02",
      due: "2026-11-16",
      delivered: true,
    },
  ],
};
