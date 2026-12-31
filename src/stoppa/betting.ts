import { afterDealer, type Bet, ceilingOf, contenders, nextBetter, wager } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { pointOf, worthOf } from './point.ts';
import { isBig, potOf } from './stakes.ts';
import type { Game } from './state.ts';

function award(game: Game, seat: number, shown: readonly (readonly number[])[]): void {
  const bets = game.players.reduce((sum, { bet }) => sum + bet, 0);
  game.award = { seat, chips: potOf(game.contest, game.players.length) + bets, shown };
  game.phase = 'shown';
}

function compare(game: Game): void {
  const staying = contenders(game.players);
  const shown = game.players.map(({ hand, fresh }, seat) => (staying.includes(seat) ? pointOf(isBig(game.contest) ? hand : fresh) : []));
  const worth = (seat: number): number => worthOf(entry(shown, seat, 'point'));
  const winner = afterDealer(game).filter(seat => staying.includes(seat)).reduce((best, seat) => (worth(seat) > worth(best) ? seat : best));
  award(game, winner, shown);
}

export function contend(game: Game): void {
  for (const player of game.players) Object.assign(player, { bet: 0, standing: 'waiting' });
  game.award = null;
  game.phase = 'bet';
  game.turn = entry(afterDealer(game), 0, 'seat');
  if (ceilingOf(game.players) === 0) compare(game);
}

function advance(game: Game, seat: number): void {
  const { players } = game;
  const staying = contenders(game.players);
  const [only, ...others] = staying;
  if (only !== undefined && others.length === 0) {
    award(game, only, players.map(() => []));
    return;
  }
  const next = nextBetter(players, seat);
  if (next === null) compare(game);
  else game.turn = next;
}

export function bet(game: Game, seat: number, play: Bet): void {
  wager(game.players, seat, play);
  advance(game, seat);
}

export function pay({ award: won, contest, players }: Game): void {
  if (won === null) throw new Error('there is no pot to pay');
  const winner = entry(players, won.seat, 'player');
  winner.chips += won.chips;
  if (isBig(contest)) winner.big += 1;
  else winner.small += 1;
}
