import { entry } from '../game/errors.ts';
import { foremost } from '../game/pairing.ts';
import { thirdsIn, WHOLE } from '../tressette/cards.ts';
import { roundsFor } from './deal.ts';
import type { Contract } from './moves.ts';
import type { Game } from './state.ts';

export const NEEDED = 6;
export const STAKES: Readonly<Record<Contract, number>> = { chiamo: 1, solo: 2, solissimo: 4 };

export function victors(scores: readonly number[], changes: readonly number[], quick: boolean): number[] {
  if (quick) return changes.flatMap((change, seat) => (change > 0 ? [seat] : []));
  const leaders = foremost(scores);
  return leaders.length === scores.length ? [] : leaders;
}

export function settle(game: Game, last: number): void {
  const { best, players, stock, quick, round } = game;
  if (best === null) throw new Error('there is no call to settle');
  const own = entry(players, best.seat, 'player').won;
  const closing = last === best.seat ? thirdsIn(stock) + WHOLE : 0;
  const thirds = thirdsIn(own) + closing;
  const made = thirds >= NEEDED * WHOLE;
  const swept = own.length === 0 || players.every(({ won }, seat) => seat === best.seat || won.length === 0);
  const stake = STAKES[best.contract] * (swept ? 2 : 1) * (made ? 1 : -1);
  const changes = players.map((_, seat) => (seat === best.seat ? stake * (players.length - 1) : -stake));
  players.forEach((player, seat) => { player.score += entry(changes, seat, 'change'); });
  const over = quick || round === roundsFor(players.length);
  game.outcome = { thirds, made, swept, last, buried: stock, changes, winners: over ? victors(players.map(({ score }) => score), changes, quick) : [] };
  game.phase = over ? 'over' : 'scored';
}
