import assert from "node:assert/strict";
import test from "node:test";
import {
  ALL_CATEGORIES,
  availableProducts,
  countByAvailability,
  filterByAvailability,
  filterProducts,
  isCategorySelected,
  normalizeProductImages,
  productCategories,
  productImages,
  stockLabel,
  toggleCategorySelection,
} from "../src/domain/products.ts";
import { countReservationsByFilter } from "../src/domain/reservations.ts";
import { initialStore } from "../src/domain/seed.ts";

test("productCategories devuelve categorías únicas en orden", () => {
  const categories = productCategories(initialStore.products);
  assert.ok(categories.length > 0);
  assert.equal(new Set(categories).size, categories.length);
});

test("filterProducts filtra por búsqueda sin acentos y por categoría", () => {
  const all = filterProducts(initialStore.products, "", ALL_CATEGORIES);
  assert.equal(all.length, initialStore.products.length);

  const first = initialStore.products[0];
  const byCategory = filterProducts(initialStore.products, "", first.category);
  assert.ok(byCategory.length > 0);
  assert.ok(byCategory.every((item) => item.category === first.category));

  const byName = filterProducts(
    initialStore.products,
    first.name.slice(0, 4).toUpperCase(),
    ALL_CATEGORIES,
  );
  assert.ok(byName.some((item) => item.id === first.id));
});

test("countReservationsByFilter suma correctamente todos los estados", () => {
  const counts = countReservationsByFilter(initialStore.reservations);
  assert.equal(
    counts["En curso"] + counts.Pagados + counts.Entregados,
    counts.Todos,
  );
  assert.equal(counts.Todos, initialStore.reservations.length);
});

test("availableProducts oculta productos agotados y stockLabel describe disponibilidad", () => {
  const mixed = [
    { ...initialStore.products[0], stock: 0 },
    { ...initialStore.products[1], stock: 1 },
    { ...initialStore.products[2], stock: 4 },
  ];
  assert.equal(availableProducts(mixed).length, 2);
  assert.equal(stockLabel(0), "Agotado");
  assert.equal(stockLabel(1), "Pieza única");
  assert.equal(stockLabel(4), "4 disponibles");
});

test("el catálogo separa productos disponibles y agotados", () => {
  const products = [
    { ...initialStore.products[0], id: "a", stock: 3 },
    { ...initialStore.products[0], id: "b", stock: 0 },
    { ...initialStore.products[0], id: "c", stock: 1 },
  ];
  assert.deepEqual(
    filterByAvailability(products, "Disponibles").map((item) => item.id),
    ["a", "c"],
  );
  assert.deepEqual(
    filterByAvailability(products, "Agotados").map((item) => item.id),
    ["b"],
  );
  assert.equal(filterByAvailability(products, "Todos").length, 3);
  assert.deepEqual(countByAvailability(products), {
    Todos: 3,
    Disponibles: 2,
    Agotados: 1,
  });
});

test("productImages deduplica y respeta el máximo de 3 fotos", () => {
  assert.deepEqual(
    normalizeProductImages([" a.jpg ", "b.jpg", "a.jpg", "c.jpg", "d.jpg"]),
    ["a.jpg", "b.jpg", "c.jpg"],
  );
  assert.deepEqual(
    productImages({ image: "main.jpg", images: ["second.jpg", "main.jpg", "third.jpg"] }),
    ["main.jpg", "second.jpg", "third.jpg"],
  );
  assert.deepEqual(productImages({ image: "only.jpg" }), ["only.jpg"]);
  assert.deepEqual(productImages(undefined), []);
});

test("toggleCategorySelection activa una categoría y la limpia al volver a tocarla", () => {
  assert.equal(toggleCategorySelection("", "Otros"), "Otros");
  assert.equal(toggleCategorySelection("Otros", "Otros"), "");
  assert.equal(toggleCategorySelection(" otros ", "Otros"), "");
  assert.equal(toggleCategorySelection("Ropa", "Otros"), "Otros");
  assert.equal(isCategorySelected(" otros ", "Otros"), true);
  assert.equal(isCategorySelected("", "Otros"), false);
});
