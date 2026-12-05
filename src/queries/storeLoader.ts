export function createCoalescedLoader<K, T>(
  load: (key: K) => Promise<T>,
): (key: K) => Promise<T> {
  const inflight = new Map<K, Promise<T>>();

  return (key: K) => {
    const existing = inflight.get(key);
    if (existing) return existing;

    const promise = load(key).finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, promise);
    return promise;
  };
}
