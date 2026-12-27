export type CoalescedLoader<K, T> = {
  (key: K): Promise<T>;
  forget: (key: K) => void;
};

export function createCoalescedLoader<K, T>(
  load: (key: K) => Promise<T>,
): CoalescedLoader<K, T> {
  const inflight = new Map<K, Promise<T>>();

  const loadOnce = (key: K) => {
    const existing = inflight.get(key);
    if (existing) return existing;

    const promise = load(key).finally(() => {
      if (inflight.get(key) === promise) inflight.delete(key);
    });
    inflight.set(key, promise);
    return promise;
  };

  return Object.assign(loadOnce, {
    forget: (key: K) => {
      inflight.delete(key);
    },
  });
}
