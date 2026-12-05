import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { indexProducts } from "../domain/products";
import {
  addProduct,
  addReservation,
  cancelReservation,
  deleteProduct,
  markDelivered,
  recordPayment,
  updateProductStock,
  updateProfile,
} from "../domain/store";
import type {
  Payment,
  Product,
  ProductIndex,
  Reservation,
  Store,
} from "../domain/types";
import { refreshAuthSession } from "../services/authApi";
import { errorFeedback } from "../services/feedback";
import {
  apiCancelReservation,
  apiCreateProduct,
  apiCreateReservation,
  apiDeleteProduct,
  apiMarkDelivered,
  apiRecordPayment,
  apiUpdateProductStock,
  apiUpdateProfile,
  fetchStore,
} from "../services/storeApi";
import { fixtureStore } from "../domain/fixtures";
import { useAuthActions, useAuthReady, useAuthSession } from "./AuthProvider";
import { useFixture } from "./fixtureMode";
import { useNotify } from "./ToastProvider";
import { today } from "../utils/dates";

const EMPTY_STORE: Store = {
  name: "",
  owner: "",
  products: [],
  reservations: [],
};

export type StoreActions = {
  refresh: () => Promise<void>;
  addProduct: (product: Product) => void;
  updateProductStock: (productId: string, stock: number) => void;
  deleteProduct: (productId: string) => void;
  addReservation: (reservation: Reservation) => void;
  cancelReservation: (reservationId: string) => void;
  recordPayment: (reservationId: string, payment: Payment) => void;
  markDelivered: (reservationId: string) => void;
  updateProfile: (profile: { name: string; owner: string }) => void;
};

const StoreContext = createContext<Store | null>(null);
const ProductIndexContext = createContext<ProductIndex | null>(null);
const ActionsContext = createContext<StoreActions | null>(null);
const ReadyContext = createContext(false);

export function StoreProvider({ children }: { children: ReactNode }) {
  const session = useAuthSession();
  const authReady = useAuthReady();
  const authActions = useAuthActions();
  const notify = useNotify();
  const [store, setStore] = useState<Store>(EMPTY_STORE);
  const [ready, setReady] = useState(false);
  const storeRef = useRef(EMPTY_STORE);
  const sessionRef = useRef(session);
  const fixture = useFixture();
  const fixtureRef = useRef(fixture);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    fixtureRef.current = fixture;
  }, [fixture]);

  const replaceStore = useCallback((next: Store) => {
    storeRef.current = next;
    setStore(next);
  }, []);

  const reportError = useCallback(
    (cause: unknown, fallback: string) => {
      errorFeedback();
      notify(cause instanceof Error ? cause.message : fallback, "error");
    },
    [notify],
  );

  const withFreshToken = useCallback(
    async <T,>(run: (token: string) => Promise<T>): Promise<T> => {
      const current = sessionRef.current;
      if (!current) throw new Error("Debes iniciar sesión.");
      try {
        return await run(current.accessToken);
      } catch (cause) {
        const status =
          typeof cause === "object" && cause !== null && "status" in cause
            ? (cause as { status?: number }).status
            : undefined;
        if (status === 401 && current.refreshToken) {
          const refreshed = await refreshAuthSession(current.refreshToken);
          await authActions.setSession(refreshed);
          return run(refreshed.accessToken);
        }
        throw cause;
      }
    },
    [authActions],
  );

  const sync = useCallback(
    async (run: (token: string) => Promise<unknown>) => {
      if (fixtureRef.current !== "real") return;
      await withFreshToken(run);
    },
    [withFreshToken],
  );

  const optimistic = useCallback(
    (
      transition: (current: Store) => Store,
      request: (token: string) => Promise<unknown>,
      failureMessage: string,
    ) => {
      const previous = storeRef.current;
      replaceStore(transition(previous));
      void sync(request).catch((cause: unknown) => {
        replaceStore(previous);
        reportError(cause, failureMessage);
      });
    },
    [replaceStore, sync, reportError],
  );

  const userId = session?.user.id;

  useEffect(() => {
    if (!authReady) return;
    const fixed = fixtureStore(fixture, today());
    if (fixed) {
      replaceStore(fixed);
      setReady(true);
      return;
    }
    if (!userId) {
      replaceStore(EMPTY_STORE);
      setReady(true);
      return;
    }
    let mounted = true;
    setReady(false);
    withFreshToken((token) => fetchStore(token))
      .then((remote) => {
        if (mounted) replaceStore(remote);
      })
      .catch((cause: unknown) => {
        if (!mounted) return;
        const user = sessionRef.current?.user;
        replaceStore({
          name: user?.storeName ?? "",
          owner: user?.owner ?? "",
          products: [],
          reservations: [],
        });
        reportError(cause, "No pudimos cargar los datos de tu cuenta.");
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [authReady, userId, fixture, withFreshToken, replaceStore, reportError]);

  const products = useMemo(
    () => indexProducts(store.products),
    [store.products],
  );

  const actions = useMemo<StoreActions>(
    () => ({
      refresh: async () => {
        const fixed = fixtureStore(fixtureRef.current, today());
        if (fixed) {
          replaceStore(fixed);
          return;
        }
        if (!sessionRef.current) return;
        try {
          replaceStore(await withFreshToken((token) => fetchStore(token)));
        } catch (cause) {
          reportError(cause, "No pudimos actualizar tus datos.");
        }
      },
      addProduct: (product) =>
        optimistic(
          (current) => addProduct(current, product),
          (token) => apiCreateProduct(token, product),
          "No pudimos guardar el producto.",
        ),
      updateProductStock: (productId, stock) =>
        optimistic(
          (current) => updateProductStock(current, productId, stock),
          (token) => apiUpdateProductStock(token, productId, stock),
          "No pudimos actualizar el stock.",
        ),
      deleteProduct: (productId) =>
        optimistic(
          (current) => deleteProduct(current, productId),
          (token) => apiDeleteProduct(token, productId),
          "No pudimos eliminar el producto.",
        ),
      addReservation: (reservation) =>
        optimistic(
          (current) => addReservation(current, reservation),
          (token) => apiCreateReservation(token, reservation),
          "No pudimos crear el apartado.",
        ),
      cancelReservation: (reservationId) =>
        optimistic(
          (current) => cancelReservation(current, reservationId),
          (token) => apiCancelReservation(token, reservationId),
          "No pudimos cancelar el apartado.",
        ),
      recordPayment: (id, payment) =>
        optimistic(
          (current) => recordPayment(current, id, payment),
          (token) => apiRecordPayment(token, id, payment),
          "No pudimos registrar el abono.",
        ),
      markDelivered: (id) => {
        const date = today();
        optimistic(
          (current) => markDelivered(current, id, date),
          (token) => apiMarkDelivered(token, id, date),
          "No pudimos marcar la entrega.",
        );
      },
      updateProfile: (profile) =>
        optimistic(
          (current) => updateProfile(current, profile),
          (token) => apiUpdateProfile(token, profile),
          "No pudimos actualizar tu negocio.",
        ),
    }),
    [withFreshToken, replaceStore, reportError, optimistic],
  );

  return (
    <ReadyContext.Provider value={ready}>
      <ActionsContext.Provider value={actions}>
        <StoreContext.Provider value={store}>
          <ProductIndexContext.Provider value={products}>
            {children}
          </ProductIndexContext.Provider>
        </StoreContext.Provider>
      </ActionsContext.Provider>
    </ReadyContext.Provider>
  );
}

function required<T>(value: T | null, hook: string): T {
  if (value === null) throw new Error(`${hook} requires StoreProvider`);
  return value;
}

export const useStore = () => required(useContext(StoreContext), "useStore");

export const useProductIndex = () =>
  required(useContext(ProductIndexContext), "useProductIndex");

export const useStoreActions = () =>
  required(useContext(ActionsContext), "useStoreActions");

export const useStoreReady = () => useContext(ReadyContext);
