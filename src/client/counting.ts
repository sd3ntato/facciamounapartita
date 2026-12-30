export function cardsOf(count: number): string {
  return count === 1 ? '1 carta' : `${String(count)} carte`;
}
