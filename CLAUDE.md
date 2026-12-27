# Aparta

Expo Router app for iOS and Android, plus a separate web app in `web/`, for managing layaway reservations. UI copy is in Spanish.

## Rules

- **Never write comments in code.** No `//`, `/* */`, or JSX `{/* */}` comments in `app/`, `src/`, `tests/`, `web/src/`, or `web/tests/`. Express intent through names, small functions, and tests instead. `tests/no-comments.test.ts` enforces this and fails the suite on any comment.
- Keep business rules out of components. Validation, calculations, and store transitions belong in `src/domain/` as pure functions with tests.
- Inside `src/domain/` and `src/utils/`, import other modules with relative paths and the `.ts` extension so `node --test` can run them without a bundler. Do not import React Native or Expo there.
- Never mutate the store. Transitions in `src/domain/store.ts` return a new `Store` and keep untouched reservations and products referentially equal so memoized rows skip re-rendering. The optimistic updates in `src/queries/cacheTransitions.ts` and `web/src/queries/storeMutation.ts` reuse them.
- Read and write business data through the hooks in `src/queries/` (`useProductsQuery`, `useReservationsQuery`, `useRecordPaymentMutation`, and so on), never by calling `src/services/storeApi.ts` for data a query already covers. In `web/`, use the hooks in `web/src/queries/`. Build store query keys with `queryKeys` in both apps.
- Mutations update the cache in `onMutate` and restore it in `onError`. Spread `useStoreWrite(kind)` into native mutations and use `useStoreMutation` on the web: they send writes in order, discard store reads that started before the write, and invalidate only the domains listed in `WRITE_TARGETS`.
- `keys.ts`, `invalidation.ts`, `queryState.ts`, and `storeLoader.ts` in `src/queries/` are shared with `web/` through `@queries`. Keep them free of React, React Native, and TanStack Query imports, and list any new shared file in `web/Dockerfile` and its `.dockerignore`.
- Read session, theme, and messages through the narrowest hook: `useAuthSession`, `useAuthReady`, `useAuthActions`, `useThemeColors`, `useThemedStyles`, `useNotify`. Show messages with `useNotify`; only `Toast` reads `useToastMessage`.
- The native app must not contain prices, purchases, or links to pay. Those live only in `web/`; `tests/native-store-policy.test.ts` enforces it.
- In `web/`, build UI from the shadcn/ui components in `web/src/components/ui/` and style with their tokens (`bg-card`, `text-muted-foreground`, `border-input`). Do not hand-write buttons, inputs, dialogs, tables, or cards. Links that look like buttons use `ButtonLink` or `ExternalButton`; toasts go through `notify`.
- Look products up through `useProductIndex()` (a `Map`), never `products.find` inside lists or loops.
- Long lists use `FlatList` with memoized rows, a module-level `keyExtractor`, a `useCallback` `renderItem`, and `useDeferredValue` for search input.
- Route handlers that only navigate are defined at module level so they stay referentially stable.
- Reuse the cached formatters in `src/utils/format.ts` and `src/utils/dates.ts`; do not call `toLocaleDateString` or create `Intl` formatters during render.

## Layout

- `app/`: Expo Router routes and layouts. Thin; they wire navigation into features.
- `src/domain/`: types, seed data, reservation rules, clients, overview, reports, plans and billing, validation, store transitions, WhatsApp messages. Shared with `web/`.
- `src/utils/`: pure helpers for money, dates, phone numbers, search, and collections. Shared with `web/`.
- `src/queries/`: TanStack Query provider, keys, queries, and optimistic mutations against the API.
- `src/state/`: `AuthProvider`, `ThemeProvider`, and `ToastProvider`.
- `src/services/`: API calls and platform side effects such as secure session storage, biometrics, haptics, photos, and sharing.
- `web/`: landing and business panel for browsers (TanStack Start, Tailwind, TanStack Query). Its own pnpm package; imports `src/domain`, `src/utils`, and the shared files of `src/queries` through `@domain`, `@utils`, and `@queries`. See `web/README.md`.
- `backend/`: Go API with PostgreSQL.
- `src/features/`, `src/screens/`, `src/components/`: UI.

## Commands

- `pnpm run check` runs the typecheck and all tests. Run it before finishing any change. If you touch `web/`, `src/domain/`, `src/utils/`, or `src/queries/`, also run it inside `web/`.
- `pnpm test` runs the tests only.
- `pnpm run build` exports the iOS and Android bundles. The web app builds with `pnpm run build` inside `web/`.
- `pnpm run backend:up` starts PostgreSQL and the API in Docker; `pnpm run api:test` runs the Go tests.
