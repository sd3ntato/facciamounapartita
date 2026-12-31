import { afterDealer, ceilingOf, contenders, topOf, wager } from '../game/betting.ts';
import { entry, refuse } from '../game/errors.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';
import { beats, HAND, lowestFor, worthOf } from './worth.ts';

export function bestOf(hands: readonly (readonly number[])[], seats: readonly number[]): number {
  const lowest = lowestFor(hands.length);
  return seats.reduce((best, seat) => (beats(worthOf(entry(hands, seat, 'hand'), lowest), worthOf(entry(hands, best, 'hand'), lowest)) ? seat : best));
}

function award(game: Game, seat: number, compared: boolean): void {
  game.award = { seat, chips: game.pot, compared };
  game.phase = 'shown';
}

export function open(game: Game): void {
  const { players } = game;
  const staying = contenders(players);
  game.turn = bestOf(players.map(({ hand }) => hand.slice(1)), staying);
  for (const seat of staying) entry(players, seat, 'player').standing = 'waiting';
  game.phase = ceilingOf(players) === 0 ? 'gather' : 'bet';
}

function collect(game: Game): void {
  for (const player of game.players) {
    game.pot += player.bet;
    player.bet = 0;
  }
  game.phase = 'gather';
}

export function bet(game: Game, seat: number, play: Play): void {
  const { players } = game;
  const top = topOf(players);
  refuse(play.type === 'check' && top > 0, 'qualcuno ha già puntato');
  refuse(play.type === 'pass' && top === 0, 'puoi restare senza puntare');
  if (play.type === 'check') entry(players, seat, 'player').standing = 'in';
  else wager(players, seat, play);
  const now = topOf(players);
  const next = afterDealer({ dealer: seat, players }).find(other => {
    const { standing, bet: put } = entry(players, other, 'player');
    return other !== seat && standing !== 'out' && (standing === 'waiting' || put < now);
  });
  if (next === undefined || contenders(players).length === 1) collect(game);
  else game.turn = next;
}

export function dealOn(game: Game): void {
  const { players, stock } = game;
  const staying = contenders(players);
  const [only, ...others] = staying;
  if (only === undefined) throw new Error('nobody is left in the hand');
  if (others.length === 0) award(game, only, false);
  else if (entry(players, only, 'player').hand.length === HAND) award(game, bestOf(players.map(({ hand }) => hand), staying), true);
  else {
    for (const seat of afterDealer(game).filter(other => staying.includes(other))) entry(players, seat, 'player').hand.push(...stock.splice(-1));
    open(game);
  }
}
