export function stableIndex(key: string, size: number): number {
  if (size <= 0) return 0;
  let hash = 0;
  for (let index = 0; index < key.length; index++)
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  return hash % size;
}
