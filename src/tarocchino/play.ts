import { nextDealer } from '../game/common.ts';
import { entry, refuse } from '../game/errors.ts';
import { discardable, duty, FOOL, holder, playable } from './cards.ts';
import { meldsIn } from './melds.ts';
import { BURIED, type Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game } from './state.ts';

function bury(game: Game, seat: number, cards: readonly number[]): Game {
  const player = entry(game.players, seat, 'player');
  refuse(game.phase !== 'bury', 'le carte si scartano prima di giocare');
  refuse(new Set(cards).size !== BURIED, `devi scartare ${String(BURIED)} carte`);
  refuse(cards.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  refuse(!cards.every(discardable), 'le carte da 5 punti non si scartano');
  player.hand = player.hand.filter(id => !cards.includes(id));
  Object.assign(game, { stock: [...cards], phase: 'play', turn: nextDealer(game) });
  return game;
}

function lay(game: Game, seat: number, id: number): Game {
  const { players, trick } = game;
  const player = entry(players, seat, 'player');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  const owed = duty(player.hand, trick);
  if (!playable(player.hand, trick).includes(id) && owed !== null) refuse(true, `devi ${owed}`);
  player.declared ??= meldsIn(player.hand);
  player.hand = player.hand.filter(held => held !== id);
  trick.push({ seat, card: id });
  if (trick.length === players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % players.length;
  return game;
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'bury' && game.phase !== 'play') || game.turn !== seat, 'non è il tuo turno');
  if (move.type === 'bury') return bury(game, seat, move.cards);
  refuse(game.phase === 'bury', `prima scarta ${String(BURIED)} carte`);
  return lay(game, seat, move.card);
}

export function collect(game: Game): Game {
  const { players, trick } = game;
  const taker = holder(trick);
  if (game.phase !== 'taken' || taker === null) throw new Error('there is no trick to collect');
  const winner = entry(players, taker.seat, 'player');
  winner.tricks += 1;
  for (const { seat, card } of trick) (card === FOOL ? entry(players, seat, 'player') : winner).won.push(card);
  Object.assign(game, { trick: [], turn: taker.seat, phase: 'play' });
  if (players.every(({ hand }) => hand.length === 0)) settle(game, taker.seat);
  return game;
}
