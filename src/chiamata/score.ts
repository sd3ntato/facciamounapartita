import { pointsIn } from '../briscola/cards.ts';
import { entry } from '../game/errors.ts';
import { foremost } from '../game/pairing.ts';
import type { Game, Outcome } from './state.ts';

const STEP = 10;
const PLAIN = 70;
const DEAREST = 5;

export function stakeOf(points: number): number {
  return Math.min(DEAREST, 1 + Math.max(0, Math.ceil((points - PLAIN) / STEP)));
}

function shares(seats: number, caller: number, partner: number): number[] {
  const shared = Array.from({ length: seats }, () => -1);
  shared[partner] = 1;
  shared[caller] = caller === partner ? seats - 1 : 2;
  return shared;
}

function winnersOf({ quick, players }: Game, changes: readonly number[]): number[] {
  if (quick) return changes.flatMap((change, seat) => (change > 0 ? [seat] : []));
  const leaders = foremost(players.map(({ score }) => score));
  return leaders.length === players.length ? [] : leaders;
}

export function settle(game: Game): void {
  const { best, partner, players, quick, round } = game;
  if (best === null || partner === null) throw new Error('there is no call to settle');
  const won = players.flatMap(({ won: cards }, seat) => (seat === best.seat || seat === partner ? cards : []));
  const points = pointsIn(won);
  const made = points >= best.points;
  const swept = won.length === 0 || players.every(({ won: cards }, seat) => seat === best.seat || seat === partner || cards.length === 0);
  const stake = stakeOf(best.points) * (swept ? 2 : 1) * (made ? 1 : -1);
  const changes = shares(players.length, best.seat, partner).map(share => share * stake);
  players.forEach((player, seat) => { player.score += entry(changes, seat, 'change'); });
  const over = quick || round === players.length;
  game.outcome = { points, made, swept, changes, winners: over ? winnersOf(game, changes) : [] } satisfies Outcome;
  game.phase = over ? 'over' : 'scored';
}
