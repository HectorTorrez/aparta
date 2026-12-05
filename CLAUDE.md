# Aparta

Expo Router app (React Native + web) for managing layaway reservations. UI copy is in Spanish.

## Rules

- **Never write comments in code.** No `//`, `/* */`, or JSX `{/* */}` comments in `app/`, `src/`, `tests/`, or `scripts/`. Express intent through names, small functions, and tests instead. `tests/no-comments.test.ts` enforces this and fails the suite on any comment.
- Keep business rules out of components. Validation, calculations, and store transitions belong in `src/domain/` as pure functions with tests.
- Inside `src/domain/` and `src/utils/`, import other modules with relative paths and the `.ts` extension so `node --test` can run them without a bundler. Do not import React Native or Expo there.
- Never mutate the store. Transitions in `src/domain/store.ts` return a new `Store` and keep untouched reservations and products referentially equal so memoized rows skip re-rendering.
- Components read state through the narrowest hook: `useStore`, `useProductIndex`, `useStoreActions`, `useStoreReady`, `useNotify`. Show messages with `useNotify`; only `Toast` reads `useToastMessage`.
- Look products up through `useProductIndex()` (a `Map`), never `products.find` inside lists or loops.
- Long lists use `FlatList` with memoized rows, a module-level `keyExtractor`, a `useCallback` `renderItem`, and `useDeferredValue` for search input.
- Route handlers that only navigate are defined at module level so they stay referentially stable.
- Reuse the cached formatters in `src/utils/format.ts` and `src/utils/dates.ts`; do not call `toLocaleDateString` or create `Intl` formatters during render.

## Layout

- `app/`: Expo Router routes and layouts. Thin; they wire navigation into features.
- `src/domain/`: types, seed data, reservation rules, clients, overview, validation, store transitions, client snapshot links.
- `src/utils/`: pure helpers for money, dates, phone numbers, search, collections, and debounced writes.
- `src/state/`: `StoreProvider` (split store, product index, actions, and ready contexts, debounced persistence) and `ToastProvider`.
- `src/services/`: platform side effects such as storage, haptics, photos, and sharing.
- `src/features/`, `src/screens/`, `src/components/`: UI.

## Commands

- `pnpm run check` runs the typecheck and all tests. Run it before finishing any change.
- `pnpm test` runs the tests only.
- `pnpm run build` exports the web build.
