export const PANEL_CONTENT =
  "mx-auto w-full max-w-5xl px-4 pt-5 pb-28 sm:px-8 lg:py-10";

export const DETAIL_COLUMNS =
  "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]";

export const RESERVATION_COLUMNS = {
  due: "hidden w-32 md:table-cell",
  balance: "w-28 text-right tabular-nums sm:w-32",
  actions: "w-13 pl-0 md:w-44",
};

export const PRODUCT_COLUMNS = {
  category: "hidden w-44 md:table-cell",
  stock: "hidden w-40 sm:table-cell",
  price: "w-28 text-right font-semibold tabular-nums sm:w-32",
};

export const CLIENT_COLUMNS = {
  phone: "hidden w-48 tabular-nums md:table-cell",
  owed: "w-32 text-right tabular-nums sm:w-36",
};
