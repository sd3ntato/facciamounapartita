import { ACE, card, isWild } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { homeOf, meldsOf } from '../game/sides.ts';
import { burracoOf } from './meld.ts';
import { type Count, type Game, teamOf } from './state.ts';
import { entry } from '../game/errors.ts';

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

function counted(melds: readonly Meld[], pot: boolean, hand: readonly number[], closed: boolean, among: number): Count {
  const cards = total(melds.flatMap(meld => meld.cards));
  const kinds = melds.map(burracoOf);
  const clean = CLEAN * kinds.filter(kind => kind === 'clean').length;
  const dirty = DIRTY * kinds.filter(kind => kind === 'dirty').length;
  const closing = closed ? CLOSING : 0;
  const potless = pot ? 0 : POTLESS;
  const held = total(hand);
  const whole = cards + clean + dirty + closing - potless - held;
  const points = Math.floor(whole / among);
  return { cards, clean, dirty, closing, potless, held, shared: whole - points, points };
}

export function scoresOf(game: Game): number[] {
  return game.players.map((_, seat) => entry(game.sides, homeOf(seat, game.sides), 'side').score);
}

export function settle(game: Game, closer: number | null): void {
  const counts = game.sides.map((side, index) => {
    const team = teamOf(game, index);
    const hand = game.players.flatMap((player, seat) => (teamOf(game, seat) === team ? player.hand : []));
    const among = [...game.sides.keys()].filter(other => teamOf(game, other) === team).length;
    const count = counted(meldsOf(game, team), side.pot, hand, closer !== null && teamOf(game, closer) === team, among);
    side.score += count.points;
    return count;
  });
  const scores = scoresOf(game);
  const winners = game.quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.draft = [];
  game.outcome = { closer, counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
