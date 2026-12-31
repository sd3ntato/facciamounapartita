import { leadersOf, foremost, single } from '../game/pairing.ts';
import { PLAIN_DECK } from '../game/french.ts';
import { pointsIn } from './cards.ts';
import type { Game } from './state.ts';

export const TARGET = 100;
export const HAND_POINTS = pointsIn(PLAIN_DECK.map(({ id }) => id));

function winnersIn({ quick, players }: Game): number[] {
  const ranked = players.map(({ score }) => -score);
  if (quick) return foremost(ranked);
  return players.some(({ score }) => score >= TARGET) ? leadersOf(ranked, single) : [];
}

export function settle(game: Game): void {
  const taken = game.players.map(({ won }) => pointsIn(won));
  const all = taken.indexOf(HAND_POINTS);
  const sweeper = all < 0 ? null : all;
  const points = sweeper === null ? taken : taken.map((_, seat) => (seat === sweeper ? 0 : HAND_POINTS));
  game.players.forEach((player, seat) => { player.score += points[seat] ?? 0; });
  const winners = winnersIn(game);
  game.outcome = { taken, points, sweeper, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
