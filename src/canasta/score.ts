import { ACE, card, isWild } from '../game/french.ts';
import type { SetMeld } from '../game/meld.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { canastaOf } from './meld.ts';
import { type Count, type Game, sideAt } from './state.ts';

export const TARGET = 5000;
export const NATURAL = 500;
export const MIXED = 300;
export const CLOSING = 100;
const CONCEALED = 200;
const RED_THREE = 100;
const EVERY_THREE = 4;
const JOKER = 50;
const TOP = 20;
const HIGH = 10;
const LOW = 5;
const LOWEST_HIGH = 8;

interface Opening {
  readonly from: number;
  readonly points: number;
}

const OPENINGS: readonly Opening[] = [{ from: 3000, points: 120 }, { from: 1500, points: 90 }, { from: 0, points: 50 }];
const LOWEST_OPENING = 15;

export function openingAt(score: number): number {
  return OPENINGS.find(({ from }) => score >= from)?.points ?? LOWEST_OPENING;
}

export function pointsOf(id: number): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKER;
  if (isWild(id) || held.rank === ACE) return TOP;
  return held.rank >= LOWEST_HIGH ? HIGH : LOW;
}

export function total(ids: readonly number[]): number {
  return ids.reduce((sum, id) => sum + pointsOf(id), 0);
}

function counted(melds: readonly SetMeld[], reds: number, hand: readonly number[], closing: number): Count {
  const cards = total(melds.flatMap(meld => meld.cards));
  const kinds = melds.map(canastaOf);
  const natural = NATURAL * kinds.filter(kind => kind === 'natural').length;
  const mixed = MIXED * kinds.filter(kind => kind === 'mixed').length;
  const threes = RED_THREE * (reds === EVERY_THREE ? 2 * EVERY_THREE : reds) * (melds.length > 0 ? 1 : -1) || 0;
  const held = total(hand);
  return { cards, natural, mixed, threes, closing, held, points: cards + natural + mixed + threes + closing - held };
}

function closingOf(game: Game, closer: number): number {
  const own = game.melds.filter((_, index) => index >= game.begun);
  const concealed = game.players[closer]?.laid === false && !game.shared && own.some(meld => canastaOf(meld) !== null);
  return concealed ? CONCEALED : CLOSING;
}

export function scoresOf(game: Game): number[] {
  return game.players.map((_, seat) => sideAt(game, seat).score);
}

export function settle(game: Game, closer: number | null): void {
  const counts = game.sides.map((side, index) => {
    const hand = game.players.flatMap((player, seat) => (sideOf(seat) === index ? player.hand : []));
    const count = counted(meldsOf(game, index), side.threes.length, hand, closer !== null && sideOf(closer) === index ? closingOf(game, closer) : 0);
    side.score += count.points;
    return count;
  });
  const scores = scoresOf(game);
  const winners = game.quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.draft = [];
  game.outcome = { closer, counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
