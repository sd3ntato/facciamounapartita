export function best<T>(items: readonly T[], measure: (item: T) => number): T | null {
  const [first, ...others] = items.map(item => ({ item, value: measure(item) }));
  return first === undefined ? null : others.reduce((top, one) => (one.value > top.value ? one : top), first).item;
}
