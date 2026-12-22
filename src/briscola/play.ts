import { entry, refuse } from '../game/errors.ts';
import { beats } from './cards.ts';
import { card } from '../game/neapolitan.ts';
import type { Play } from './moves.ts';
import type { Game, Thrown } from './state.ts';

export function holder(trick: readonly Thrown[], trump: number): Thrown | null {
  const [first, ...others] = trick;
  if (first === undefined) return null;
  return others.reduce((best, thrown) => (beats(thrown.card, best.card, card(trump).suit) ? thrown : best), first);
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(move.card), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(id => id !== move.card);
  game.trick.push({ seat, card: move.card });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
  return game;
}

export function collect(game: Game): Game {
  const taker = holder(game.trick, game.trump);
  if (game.phase !== 'taken' || taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(thrown => thrown.card));
  for (let step = 0; step < game.players.length; step += 1) {
    const drawn = game.stock.pop();
    if (drawn !== undefined) entry(game.players, (taker.seat + step) % game.players.length, 'player').hand.push(drawn);
  }
  game.trick = [];
  game.turn = taker.seat;
  game.phase = game.players.every(({ hand }) => hand.length === 0) ? 'over' : 'play';
  return game;
}
