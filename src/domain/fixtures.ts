import { addDays } from "../utils/dates.ts";
import { deriveClientsFromReservations } from "./clients.ts";
import { initialStore } from "./seed.ts";
import type { Payment, Product, Reservation, Store } from "./types.ts";

export const FIXTURES = ["real", "demo", "worst", "empty", "one", "huge"] as const;

export type FixtureName = (typeof FIXTURES)[number];

export const isFixtureName = (value: unknown): value is FixtureName =>
  typeof value === "string" && (FIXTURES as readonly string[]).includes(value);

const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&q=85`;

const PHOTOS = [
  photo("photo-1549298916-b41d501d3772"),
  photo("photo-1548036328-c9fa89d128fa"),
  photo("photo-1556821840-3a63f95609a7"),
  photo("photo-1608231387042-66d1773070a5"),
  photo("photo-1598033129183-c4f50c736f10"),
  photo("photo-1578985545062-69928b1d9587"),
];

const BROKEN_PHOTO = "https://imagen-no-disponible.invalid/refri-bespoke.jpg";

const payments = (
  prefix: string,
  entries: readonly (readonly [number, string])[],
): Payment[] =>
  entries.map(([amount, date], index) => ({
    id: `${prefix}-${index}`,
    amount,
    date,
  }));

function worstCaseProducts(): Product[] {
  return [
    {
      id: "w-sneaker",
      name: "Tenis Nike Air Force 1 '07 LV8 edición especial aniversario blanco/negro cuero premium con caja original talla 9.5 US...",
      category: "Calzado deportivo e importaciones del SV",
      price: 189.99,
      stock: 1,
      image: PHOTOS[0],
      images: [PHOTOS[0], BROKEN_PHOTO, PHOTOS[4]],
    },
    {
      id: "w-cap",
      name: "Gorra",
      category: "Accesorios",
      price: 8.5,
      stock: 0,
      image: PHOTOS[1],
    },
    {
      id: "w-fridge",
      name: "Refrigeradora Samsung Bespoke 4 puertas French Door 29 pies³ acero inoxidable",
      category: "Electrodomésticos",
      price: 2899.99,
      stock: 1284,
      image: BROKEN_PHOTO,
    },
    {
      id: "w-lot",
      name: "Lote 250 v² Lotificación Altos de San Juan, Nejapa",
      category: "",
      price: 999999.99,
      stock: 3,
      image: PHOTOS[3],
    },
    {
      id: "w-dress",
      name: "Vestido de quinceañera 👗✨ con pedrería",
      category: "Ropa ",
      price: 349.5,
      stock: 2,
      image: PHOTOS[4],
    },
    {
      id: "w-hoodie-a",
      name: "Hoodie essential",
      category: "Ropa",
      price: 55,
      stock: 6,
      image: PHOTOS[2],
    },
    {
      id: "w-hoodie-b",
      name: "Hoodie essential",
      category: "Ropa",
      price: 62,
      stock: 4,
      image: PHOTOS[2],
    },
  ];
}

function worstCaseReservations(today: string): Reservation[] {
  const day = (offset: number) => addDays(today, offset);
  const twentyFourFives = Array.from(
    { length: 24 },
    (_, index) => [5, day(-60 + index * 2)] as const,
  );
  const longClient =
    "Aleksandra Wiśniewska-Kowalczyk de Montesinos-Villalobos y Castellanos III";
  return [
    {
      id: "AP-100245",
      client: longClient,
      phone: "50370001234",
      productId: "w-sneaker",
      total: 189.99,
      payments: payments("w1", twentyFourFives),
      date: day(-60),
      due: day(-12),
    },
    {
      id: "AP-100244",
      client: "🌸 Doña Tere del mercado",
      phone: "50377778888",
      productId: "w-fridge",
      total: 2899.99,
      payments: payments("w2", [
        [1500, day(-40)],
        [1399.59, day(0)],
      ]),
      date: day(-40),
      due: day(3),
    },
    {
      id: "AP-100243",
      client: "J",
      phone: "",
      productId: "w-cap",
      total: 8.5,
      payments: [],
      date: day(-1),
      due: "",
    },
    {
      id: "AP-100242",
      client: "Đặng Thị Ngọc Hân",
      phone: "12135550147",
      productId: "w-dress",
      total: 349.5,
      payments: payments("w4", [[100, day(-20)]]),
      date: day(-20),
      due: day(25),
    },
    {
      id: "AP-100241",
      client: "  dana  ",
      phone: "50360001111",
      productId: "w-hoodie-a",
      total: 55,
      payments: payments("w5", [[20, day(-9)]]),
      date: day(-9),
      due: day(5),
    },
    {
      id: "AP-100240",
      client: "Lic. Ana Gabriela Quintanilla Bonilla",
      phone: "50379990000",
      productId: "w-lot",
      total: 999999.99,
      payments: payments("w6", [
        [1, day(-35)],
        [125000, day(-2)],
        [25000, day(0)],
      ]),
      date: day(-380),
      due: day(-5),
    },
    {
      id: "AP-100239",
      client: "王秀英",
      phone: "50370002222",
      productId: "w-deleted",
      total: 45,
      payments: payments("w7", [[45, day(-30)]]),
      date: day(-30),
      due: day(-2),
    },
    {
      id: "AP-100238",
      client: "نور الهدى عبد الرحمن",
      phone: "50371112222",
      productId: "w-hoodie-b",
      total: 62,
      payments: payments("w8", [[62, day(-15)]]),
      date: day(-15),
      due: day(-10),
      delivered: true,
      deliveredAt: day(-8),
    },
    {
      id: "AP-100237",
      client: "María José de la Cruz y Fernández",
      phone: "50376665555",
      productId: "w-hoodie-a",
      total: 55,
      payments: payments("w9", [[10, day(-4)]]),
      date: day(-4),
      due: day(10),
    },
    {
      id: "AP-100236",
      client: "🦊",
      phone: "50378889999",
      productId: "w-dress",
      total: 349.5,
      payments: payments("w10", [[349.5, day(-7)]]),
      date: day(-7),
      due: day(1),
    },
    {
      id: "AP-100235",
      client: longClient,
      phone: "50370001234",
      productId: "w-hoodie-b",
      total: 62,
      payments: payments("w11", [[62, day(-22)]]),
      date: day(-25),
      due: day(-15),
      delivered: true,
    },
    {
      id: "AP-100234",
      client: longClient,
      phone: "50370001234",
      productId: "w-hoodie-a",
      total: 55,
      payments: payments("w12", [[25, day(-3)]]),
      date: day(-5),
      due: day(14),
    },
    {
      id: "AP-100233",
      client: longClient,
      phone: "50370001234",
      productId: "w-dress",
      total: 349.5,
      payments: payments("w13", [[349.5, day(-1)]]),
      date: day(-10),
      due: day(4),
    },
    {
      id: "AP-100232",
      client: "Sofía <script>alert(1)</script> &amp; **VIP**",
      phone: "50374445555",
      productId: "w-hoodie-a",
      total: 55,
      payments: payments("w14", [[15, day(-6)]]),
      date: day(-6),
      due: day(8),
    },
  ];
}

export function worstCaseStore(today: string): Store {
  const reservations = worstCaseReservations(today);
  const derived = deriveClientsFromReservations(reservations);
  return {
    name: "Boutique y Variedades La Bendición de Dios, Centro Histórico de Santa Tecla, SV",
    owner: "María de los Ángeles Hernández de Martínez",
    clients: [
      ...derived,
      {
        id: "c-worst-empty-1",
        name: "Christopher Alexander Montgomery III",
        phone: "491512345678901",
        createdAt: addDays(today, -120),
      },
      {
        id: "c-worst-empty-2",
        name: "Jo",
        phone: "50372223333",
        createdAt: today,
      },
    ],
    products: worstCaseProducts(),
    reservations,
  };
}

export const emptyStore = (): Store => ({
  name: "",
  owner: "",
  clients: [],
  products: [],
  reservations: [],
});

export function singleStore(today: string): Store {
  const product: Product = {
    id: "one-product",
    name: "Bolso crossbody",
    category: "Accesorios",
    price: 45,
    stock: 1,
    image: PHOTOS[1],
  };
  const reservations: Reservation[] = [
    {
      id: "AP-000001",
      client: "Ana Martínez",
      phone: "50370009012",
      productId: product.id,
      total: 45,
      payments: payments("one", [[15, today]]),
      date: today,
      due: addDays(today, 1),
    },
  ];
  return {
    name: "Mi tiendita",
    owner: "Valeria",
    clients: deriveClientsFromReservations(reservations),
    products: [product],
    reservations,
  };
}

const FIRST_NAMES = [
  "María",
  "José",
  "Ana",
  "Carlos",
  "Sofía",
  "Diego",
  "Lucía",
  "Jorge",
  "Gabriela",
  "Ernesto",
  "Karla",
  "Óscar",
];

const LAST_NAMES = [
  "Hernández",
  "Martínez",
  "López",
  "Ramírez",
  "Flores",
  "Rivera",
  "Gómez",
  "Quintanilla",
  "Bonilla",
  "Mejía",
  "Alvarado",
];

const PRODUCT_KINDS = [
  ["Tenis", "Tenis"],
  ["Bolso", "Accesorios"],
  ["Hoodie", "Ropa"],
  ["Vestido", "Ropa"],
  ["Pastel", "Postres"],
  ["Licuadora", "Electrodomésticos"],
] as const;

export function hugeStore(
  today: string,
  reservationCount = 1000,
  productCount = 120,
): Store {
  const products: Product[] = Array.from({ length: productCount }, (_, i) => {
    const [kind, category] = PRODUCT_KINDS[i % PRODUCT_KINDS.length];
    return {
      id: `h-p${i}`,
      name: `${kind} modelo ${i + 1}`,
      category,
      price: 15 + ((i * 37) % 400),
      stock: i % 9,
      image: PHOTOS[i % PHOTOS.length],
    };
  });
  const reservations: Reservation[] = Array.from(
    { length: reservationCount },
    (_, i) => {
      const product = products[(i * 7) % products.length];
      const client = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 5) % LAST_NAMES.length]} ${LAST_NAMES[(i * 3 + 1) % LAST_NAMES.length]}`;
      const settled = i % 4 === 0;
      const amount = settled ? product.price : Math.round(product.price / 3);
      return {
        id: `AP-${String(200000 + i)}`,
        client,
        phone: `5037${String(1000000 + i).slice(-7)}`,
        productId: product.id,
        total: product.price,
        payments: payments(`h${i}`, [[amount, addDays(today, -(i % 90))]]),
        date: addDays(today, -(i % 90) - 1),
        due: i % 5 === 0 ? "" : addDays(today, (i % 60) - 20),
        delivered: settled && i % 8 === 0,
      };
    },
  );
  return {
    name: "Mi tiendita",
    owner: "Valeria",
    clients: deriveClientsFromReservations(reservations),
    products,
    reservations,
  };
}

export function fixtureStore(name: FixtureName, today: string): Store | null {
  switch (name) {
    case "real":
      return null;
    case "demo":
      return initialStore;
    case "worst":
      return worstCaseStore(today);
    case "empty":
      return emptyStore();
    case "one":
      return singleStore(today);
    case "huge":
      return hugeStore(today);
  }
}
