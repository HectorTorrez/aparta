export function takeFirst<T>(
  items: Iterable<T>,
  count: number,
  compare: (a: T, b: T) => number,
): T[] {
  const result: T[] = [];
  if (count <= 0) return result;
  for (const item of items) {
    if (
      result.length === count &&
      compare(item, result[result.length - 1]) >= 0
    )
      continue;
    let index = result.length;
    while (index > 0 && compare(item, result[index - 1]) < 0) index--;
    result.splice(index, 0, item);
    if (result.length > count) result.pop();
  }
  return result;
}
