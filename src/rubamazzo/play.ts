import { entry, refuse } from '../game/errors.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { matching } from '../scopa/taking.ts';
import { HAND } from './deal.ts';
import type { Play } from './moves.ts';
import type { Game, Take } from './state.ts';
import { playsOf } from './taking.ts';

function handsEmpty({ players }: Game): boolean {
  return players.every(({ hand }) => hand.length === 0);
}

export function topsOf({ players }: Game): (number | null)[] {
  return players.map(({ won }) => won.at(-1) ?? null);
}

function settle(game: Game): void {
  game.outcome = { winners: leadersOf(game.players.map(({ won }) => won.length), single) };
  game.phase = 'over';
}

function takeAway(game: Game, take: Take): void {
  game.take = take;
  game.last = take.seat;
  game.phase = 'taken';
}

function advance(game: Game): void {
  if (handsEmpty(game) && game.stock.length === 0) {
    if (game.last === null || game.lying.length === 0) settle(game);
    else takeAway(game, { seat: game.last, cards: game.lying, from: null });
    return;
  }
  game.turn = (game.turn + 1) % game.players.length;
  if (handsEmpty(game)) for (const player of game.players) player.hand = game.stock.splice(-HAND);
}

function allowed(options: readonly Play[], play: Play): boolean {
  return options.some(option => {
    if (option.type === 'steal') return play.type === 'steal' && play.from === option.from;
    return play.type === 'lay' && (option.take.length === 0 ? play.take.length === 0 : matching([option.take], play.take));
  });
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  const { card } = play;
  refuse(!player.hand.includes(card), 'quella carta non è nella tua mano');
  const options = playsOf({ lying: game.lying, tops: topsOf(game) }, card, seat);
  const idle = play.type === 'lay' && play.take.length === 0;
  refuse(idle && !allowed(options, play), 'con quella carta devi prendere');
  refuse(!allowed(options, play), play.type === 'steal' ? 'con quella carta non puoi rubare quel mazzo' : 'con quella carta non puoi prendere quelle');
  player.hand = player.hand.filter(id => id !== card);
  game.lying.push(card);
  if (play.type === 'steal') takeAway(game, { seat, cards: [card], from: play.from });
  else if (play.take.length > 0) takeAway(game, { seat, cards: [...play.take, card], from: null });
  else advance(game);
  return game;
}

export function proceed(game: Game): Game {
  const { take } = game;
  if (game.phase !== 'taken' || take === null) throw new Error('there is nothing to collect');
  const taker = entry(game.players, take.seat, 'player');
  if (take.from !== null) taker.won.push(...entry(game.players, take.from, 'player').won.splice(0));
  taker.won.push(...take.cards);
  game.lying = game.lying.filter(id => !take.cards.includes(id));
  game.take = null;
  game.phase = 'play';
  advance(game);
  return game;
}
