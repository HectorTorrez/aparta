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
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const fixture = useFixture();
  const fixtureRef = useRef(fixture);
  fixtureRef.current = fixture;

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

  useEffect(() => {
    if (!authReady) return;
    const fixed = fixtureStore(fixture, today());
    if (fixed) {
      setStore(fixed);
      setReady(true);
      return;
    }
    if (!session) {
      setStore(EMPTY_STORE);
      setReady(true);
      return;
    }
    let mounted = true;
    setReady(false);
    withFreshToken((token) => fetchStore(token))
      .then((remote) => {
        if (mounted) setStore(remote);
      })
      .catch((cause) => {
        if (!mounted) return;
        setStore({
          name: session.user.storeName,
          owner: session.user.owner,
          products: [],
          reservations: [],
        });
        errorFeedback();
        notify(
          cause instanceof Error
            ? cause.message
            : "No pudimos cargar los datos de tu cuenta.",
          "error",
        );
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [authReady, session?.user.id, fixture, withFreshToken, notify]);

  const products = useMemo(
    () => indexProducts(store.products),
    [store.products],
  );

  const actions = useMemo<StoreActions>(
    () => ({
      refresh: async () => {
        const fixed = fixtureStore(fixtureRef.current, today());
        if (fixed) {
          setStore(fixed);
          return;
        }
        if (!sessionRef.current) return;
        try {
          const remote = await withFreshToken((token) => fetchStore(token));
          setStore(remote);
        } catch (cause) {
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos actualizar tus datos.",
            "error",
          );
        }
      },
      addProduct: (product) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return addProduct(prev, product);
        });
        void sync((token) => apiCreateProduct(token, product)).catch(
          (cause) => {
            if (previous) setStore(previous);
            errorFeedback();
            notify(
              cause instanceof Error
                ? cause.message
                : "No pudimos guardar el producto.",
              "error",
            );
          },
        );
      },
      updateProductStock: (productId, stock) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return updateProductStock(prev, productId, stock);
        });
        void sync((token) =>
          apiUpdateProductStock(token, productId, stock),
        ).catch((cause) => {
          if (previous) setStore(previous);
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos actualizar el stock.",
            "error",
          );
        });
      },
      deleteProduct: (productId) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return deleteProduct(prev, productId);
        });
        void sync((token) =>
          apiDeleteProduct(token, productId),
        ).catch((cause) => {
          if (previous) setStore(previous);
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos eliminar el producto.",
            "error",
          );
        });
      },
      addReservation: (reservation) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return addReservation(prev, reservation);
        });
        void sync((token) =>
          apiCreateReservation(token, reservation),
        ).catch((cause) => {
          if (previous) setStore(previous);
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos crear el apartado.",
            "error",
          );
        });
      },
      cancelReservation: (reservationId) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return cancelReservation(prev, reservationId);
        });
        void sync((token) =>
          apiCancelReservation(token, reservationId),
        ).catch((cause) => {
          if (previous) setStore(previous);
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos cancelar el apartado.",
            "error",
          );
        });
      },
      recordPayment: (id, payment) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return recordPayment(prev, id, payment);
        });
        void sync((token) =>
          apiRecordPayment(token, id, payment),
        ).catch((cause) => {
          if (previous) setStore(previous);
          errorFeedback();
          notify(
            cause instanceof Error
              ? cause.message
              : "No pudimos registrar el abono.",
            "error",
          );
        });
      },
      markDelivered: (id) => {
        let previous: Store | null = null;
        const date = today();
        setStore((prev) => {
          previous = prev;
          return markDelivered(prev, id, date);
        });
        void sync((token) => apiMarkDelivered(token, id, date)).catch(
          (cause) => {
            if (previous) setStore(previous);
            errorFeedback();
            notify(
              cause instanceof Error
                ? cause.message
                : "No pudimos marcar la entrega.",
              "error",
            );
          },
        );
      },
      updateProfile: (profile) => {
        let previous: Store | null = null;
        setStore((prev) => {
          previous = prev;
          return updateProfile(prev, profile);
        });
        void sync((token) => apiUpdateProfile(token, profile)).catch(
          (cause) => {
            if (previous) setStore(previous);
            errorFeedback();
            notify(
              cause instanceof Error
                ? cause.message
                : "No pudimos actualizar tu negocio.",
              "error",
            );
          },
        );
      },
    }),
    [withFreshToken, sync, notify],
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
