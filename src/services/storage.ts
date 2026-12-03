import AsyncStorage from "@react-native-async-storage/async-storage";
import { initialStore } from "../domain/seed";
import { parseStoredStore } from "../domain/store";
import type { Store } from "../domain/types";

const STORAGE_KEY = "aparta-store-v1";
let writes: Promise<void> = Promise.resolve();

export async function loadStore(): Promise<Store> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? parseStoredStore(raw) : initialStore;
}

export function saveStore(store: Store) {
  const write = writes
    .catch(() => {})
    .then(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store)));
  writes = write;
  return write;
}
