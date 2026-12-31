export function cardsOf(count: number): string {
  return count === 1 ? '1 carta' : `${String(count)} carte`;
}

export function pointsOf(count: number): string {
  return count === 1 ? '1 punto' : `${String(count)} punti`;
}
