import { entry, refuse } from '../game/errors.ts';
import { suitName } from '../game/french.ts';
import { takerOf, type Thrown } from '../game/trick.ts';
import { beats, owed, playable } from './cards.ts';
import { GIVEN, type Give, type Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game } from './state.ts';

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

export function waitingIn({ players }: Pick<Game, 'players'>): number | null {
  return players.reduce<number | null>((last, { places }, seat) => (places.length === 0 ? seat : last), null);
}

function handedOver(game: Game): void {
  const seats = game.players.length;
  game.players.forEach((giver, seat) => {
    const taker = entry(game.players, (seat + game.step) % seats, 'player');
    taker.received = giver.places.map(place => entry(giver.hand, place, 'card'));
    giver.hand = giver.hand.filter((_, place) => !giver.places.includes(place));
  });
  for (const player of game.players) player.hand.push(...player.received);
  game.phase = 'play';
}

function give(game: Game, seat: number, { cards }: Give): Game {
  const player = entry(game.players, seat, 'player');
  refuse(game.phase !== 'give', 'le carte si passano prima di giocare');
  refuse(player.places.length > 0, 'hai già scelto le carte da passare');
  refuse(new Set(cards).size !== GIVEN, `scegli ${String(GIVEN)} carte`);
  refuse(cards.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  player.places = cards.map(id => player.hand.indexOf(id));
  if (waitingIn(game) === null) handedOver(game);
  return game;
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  if (move.type === 'give') return give(game, seat, move);
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(move.card), 'quella carta non è nella tua mano');
  const rule = mustFollow(player.hand, game.trick);
  if (rule !== null) refuse(!playable(player.hand, ledIn(game.trick)).includes(move.card), rule);
  player.hand = player.hand.filter(id => id !== move.card);
  game.trick.push({ seat, card: move.card });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
  return game;
}

export function collect(game: Game): Game {
  const taker = holder(game.trick);
  if (game.phase !== 'taken' || taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(({ card }) => card));
  game.trick = [];
  game.turn = taker.seat;
  game.phase = 'play';
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game);
  return game;
}
