import AsyncStorage from "@react-native-async-storage/async-storage";
import { initialStore, Store } from "../data";
const STORAGE_KEY = "aparta-store-v1";
let writes = Promise.resolve();
export async function loadStore(): Promise<Store> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return initialStore;
  const data = JSON.parse(raw);
  if (
    !Array.isArray(data.products) ||
    !Array.isArray(data.reservations) ||
    typeof data.name !== "string" ||
    typeof data.owner !== "string"
  )
    throw new Error("Datos guardados inválidos");
  return data;
}
export function saveStore(store: Store) {
  const serialized = JSON.stringify(store);
  const write = writes
    .catch(() => {})
    .then(() => AsyncStorage.setItem(STORAGE_KEY, serialized));
  writes = write;
  return write;
}
