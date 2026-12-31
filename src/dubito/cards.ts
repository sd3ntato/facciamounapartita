import { KING, plain } from '../game/french.ts';

export { PLAIN_DECK as DECK } from '../game/french.ts';

export function rankOf(id: number): number {
  return plain(id).rank;
}

export function rankAfter(rank: number): number {
  return rank % KING + 1;
}
