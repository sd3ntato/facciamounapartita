import { ACE, card, isWild } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { burracoOf } from './meld.ts';
import { type Count, type Game, sideAt } from './state.ts';

export const TARGET = 2005;
export const CLEAN = 200;
export const DIRTY = 100;
export const CLOSING = 100;
export const POTLESS = 100;
const JOKER = 30;
const PINELLA = 20;
const ACES = 15;
const HIGH = 10;
const LOW = 5;
const LOWEST_HIGH = 8;

export function pointsOf(id: number): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKER;
  if (isWild(id)) return PINELLA;
  if (held.rank === ACE) return ACES;
  return held.rank >= LOWEST_HIGH ? HIGH : LOW;
}

export function total(ids: readonly number[]): number {
  return ids.reduce((sum, id) => sum + pointsOf(id), 0);
}

function counted(melds: readonly Meld[], pot: boolean, hand: readonly number[], closed: boolean): Count {
  const cards = total(melds.flatMap(meld => meld.cards));
  const kinds = melds.map(burracoOf);
  const clean = CLEAN * kinds.filter(kind => kind === 'clean').length;
  const dirty = DIRTY * kinds.filter(kind => kind === 'dirty').length;
  const closing = closed ? CLOSING : 0;
  const potless = pot ? 0 : POTLESS;
  const held = total(hand);
  return { cards, clean, dirty, closing, potless, held, points: cards + clean + dirty + closing - potless - held };
}

export function scoresOf(game: Game): number[] {
  return game.players.map((_, seat) => sideAt(game, seat).score);
}

export function settle(game: Game, closer: number | null): void {
  const counts = game.sides.map((side, index) => {
    const hand = game.players.flatMap((player, seat) => (sideOf(seat) === index ? player.hand : []));
    const count = counted(meldsOf(game, index), side.pot, hand, closer !== null && sideOf(closer) === index);
    side.score += count.points;
    return count;
  });
  const scores = scoresOf(game);
  const winners = game.quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.draft = [];
  game.outcome = { closer, counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
