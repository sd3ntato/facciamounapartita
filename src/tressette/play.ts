import { entry, refuse } from '../game/errors.ts';
import { suitName } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import { takerOf, type Thrown } from '../game/trick.ts';
import { type Call, callsIn, callsWith } from './calls.ts';
import { beats, owed, playable } from './cards.ts';
import { firstTrick } from './deal.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game, TressetteName } from './state.ts';

export function holder(trick: readonly Thrown[]): Thrown | null {
  return takerOf(trick, beats);
}

export function ledIn(trick: readonly Thrown[]): number | null {
  return trick[0]?.card ?? null;
}

export function mustFollow(hand: readonly number[], trick: readonly Thrown[]): string | null {
  const suit = owed(hand, ledIn(trick));
  return suit === null ? null : `devi rispondere a ${suitName(suit)}`;
}

function declare(game: Game, seat: number, calls: readonly Call[]): void {
  const points = calls.reduce((total, call) => total + call.points, 0);
  game.calls.push(...calls.map(call => ({ seat, call })));
  game.players.forEach((player, other) => {
    if (!allied(seat, other, game.players.length)) return;
    player.called += points;
    player.score += points;
  });
}

export function perform(game: Game, seat: number, move: Play, name: TressetteName): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(move.card), 'quella carta non è nella tua mano');
  const rule = mustFollow(player.hand, game.trick);
  if (rule !== null) refuse(!playable(player.hand, ledIn(game.trick)).includes(move.card), rule);
  if (name === 'tressette' && firstTrick(game)) declare(game, seat, callsIn(player.hand));
  player.hand = player.hand.filter(id => id !== move.card);
  game.trick.push({ seat, card: move.card });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
  return game;
}

function draw(game: Game, seat: number, name: TressetteName): void {
  const card = game.stock.pop();
  if (card === undefined) return;
  const { hand } = entry(game.players, seat, 'player');
  hand.push(card);
  game.drawn.push({ seat, card });
  if (name === 'tressette') declare(game, seat, callsWith(hand, card));
}

export function collect(game: Game, name: TressetteName): Game {
  const taker = holder(game.trick);
  if (game.phase !== 'taken' || taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(({ card }) => card));
  game.trick = [];
  game.calls = [];
  game.drawn = [];
  game.turn = taker.seat;
  game.phase = 'play';
  for (let step = 0; step < game.players.length; step += 1) draw(game, (taker.seat + step) % game.players.length, name);
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game, taker.seat, name);
  return game;
}
