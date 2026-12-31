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

export const ACCOUNT_LAYOUT = "grid gap-6 lg:grid-cols-2 lg:*:col-span-full";
export const ACCOUNT_HALF = "lg:col-span-1!";
export const ACCOUNT_FIELDS = "grid gap-5 lg:grid-cols-2 lg:items-start";
export const ACCOUNT_SESSION =
  "lg:flex-row lg:items-center lg:justify-between";
export const BRAND_COLUMNS =
  "grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]";
export const BRAND_PREVIEW =
  "grid justify-items-center lg:place-items-center lg:rounded-2xl lg:bg-muted lg:p-6";
