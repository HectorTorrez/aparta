export function createSingleFlight<T>(keepMs: number) {
  const running = new Map<string, Promise<T>>();
  return (key: string, run: () => Promise<T>): Promise<T> => {
    const current = running.get(key);
    if (current) return current;
    const started = run();
    running.set(key, started);
    const release = () => running.delete(key);
    started.then(() => setTimeout(release, keepMs).unref?.(), release);
    return started;
  };
}
