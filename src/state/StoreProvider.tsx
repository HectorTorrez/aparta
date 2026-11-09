import React, {
  Dispatch,
  SetStateAction,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Store, initialStore } from "../data";
import { loadStore, saveStore } from "../services/storage";
type StoreContextValue = {
  store: Store;
  setStore: Dispatch<SetStateAction<Store>>;
  ready: boolean;
  toast: string;
  setToast: Dispatch<SetStateAction<string>>;
};
const StoreContext = createContext<StoreContextValue | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState(initialStore);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    let mounted = true;
    loadStore()
      .then((data) => {
        if (mounted) setStore(data);
      })
      .catch(() => {
        if (mounted) setToast("No pudimos recuperar los datos guardados.");
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    if (ready)
      saveStore(store).catch(() =>
        setToast("No se pudo guardar en este dispositivo."),
      );
  }, [store, ready]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timeout);
  }, [toast]);
  const value = useMemo(
    () => ({ store, setStore, ready, toast, setToast }),
    [store, ready, toast],
  );
  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}
export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore requires StoreProvider");
  return context;
}
