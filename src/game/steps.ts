const PLACES = ['at', 'places'];

function cardsOf(game: unknown): string {
  return JSON.stringify(game, (key, value: unknown) => (PLACES.includes(key) ? undefined : value));
}

export function sameCards(one: unknown, other: unknown): boolean {
  return cardsOf(one) === cardsOf(other);
}
