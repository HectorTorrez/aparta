import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState, Platform } from "react-native";
import { indexProducts } from "../domain/products";
import { initialStore } from "../domain/seed";
import {
  addProduct,
  addReservation,
  markDelivered,
  recordPayment,
  updateProfile,
} from "../domain/store";
import type {
  Payment,
  Product,
  ProductIndex,
  Reservation,
  Store,
} from "../domain/types";
import { loadStore, saveStore } from "../services/storage";
import { createDebouncedWriter } from "../utils/debounce";
import { useNotify } from "./ToastProvider";

const SAVE_DELAY = 300;

export type StoreActions = {
  addProduct: (product: Product) => void;
  addReservation: (reservation: Reservation) => void;
  recordPayment: (reservationId: string, payment: Payment) => void;
  markDelivered: (reservationId: string) => void;
  updateProfile: (profile: { name: string; owner: string }) => void;
};

const StoreContext = createContext<Store | null>(null);
const ProductIndexContext = createContext<ProductIndex | null>(null);
const ActionsContext = createContext<StoreActions | null>(null);
const ReadyContext = createContext(false);

export function StoreProvider({ children }: { children: ReactNode }) {
  const notify = useNotify();
  const [store, setStore] = useState(initialStore);
  const [ready, setReady] = useState(false);
  const loaded = useRef<Store>(initialStore);
  const writer = useMemo(
    () =>
      createDebouncedWriter(saveStore, SAVE_DELAY, () =>
        notify("No se pudo guardar en este dispositivo."),
      ),
    [notify],
  );

  useEffect(() => {
    let mounted = true;
    loadStore()
      .then((data) => {
        if (!mounted) return;
        loaded.current = data;
        setStore(data);
      })
      .catch(() => {
        if (mounted) notify("No pudimos recuperar los datos guardados.");
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [notify]);

  useEffect(() => {
    if (ready && store !== loaded.current) writer.schedule(store);
  }, [store, ready, writer]);

  useEffect(() => {
    const flush = () => void writer.flush();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });
    if (Platform.OS === "web") window.addEventListener("pagehide", flush);
    return () => {
      subscription.remove();
      if (Platform.OS === "web") window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [writer]);

  const products = useMemo(
    () => indexProducts(store.products),
    [store.products],
  );

  const actions = useMemo<StoreActions>(
    () => ({
      addProduct: (product) => setStore((prev) => addProduct(prev, product)),
      addReservation: (reservation) =>
        setStore((prev) => addReservation(prev, reservation)),
      recordPayment: (id, payment) =>
        setStore((prev) => recordPayment(prev, id, payment)),
      markDelivered: (id) => setStore((prev) => markDelivered(prev, id)),
      updateProfile: (profile) =>
        setStore((prev) => updateProfile(prev, profile)),
    }),
    [],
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
