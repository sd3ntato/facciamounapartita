import { entry, refuse } from '../game/errors.ts';
import { callFor } from './calling.ts';
import { shareOf } from './deal.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game, ScopaName } from './state.ts';
import { matching, MATTA, takes, valueOf } from './taking.ts';

function handsEmpty(game: Game): boolean {
  return game.players.every(({ hand }) => hand.length === 0);
}

function finishing(game: Game): boolean {
  return game.stock.length === 0 && handsEmpty(game);
}

function advance(game: Game, name: ScopaName): void {
  if (finishing(game)) {
    if (game.last === null || game.lying.length === 0) {
      settle(game, name);
      return;
    }
    game.take = { seat: game.last, cards: game.lying, sweep: null };
    game.phase = 'taken';
    return;
  }
  game.turn = (game.turn + 1) % game.players.length;
  if (handsEmpty(game)) for (const player of game.players) Object.assign(player, { hand: game.stock.splice(-shareOf(name).hand), shown: false });
  if (name === 'cirulla') callFor(game, entry(game.players, game.turn, 'player'), game.turn);
}

export function perform(game: Game, seat: number, { card, take }: Play, name: ScopaName): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(card), 'quella carta non è nella tua mano');
  const options = takes(game, card, name);
  refuse(options.length > 0 && take.length === 0, 'con quella carta devi prendere');
  refuse(take.length > 0 && !matching(options, take), 'con quella carta non puoi prendere quelle');
  player.hand = player.hand.filter(id => id !== card);
  game.lying.push(card);
  if (take.length === 0) {
    if (card === MATTA && game.matta.length > 0) game.matta = [valueOf(card, game.matta)];
    advance(game, name);
    return game;
  }
  const cards = [...take, card];
  const sweep = cards.length === game.lying.length && !finishing(game) ? card : null;
  game.take = { seat, cards, sweep };
  game.last = seat;
  game.phase = 'taken';
  return game;
}

function collect(game: Game, name: ScopaName): Game {
  const { take } = game;
  if (game.phase !== 'taken' || take === null) throw new Error('there is nothing to collect');
  const taker = entry(game.players, take.seat, 'player');
  taker.won.push(...take.cards);
  if (take.sweep !== null) taker.swept.push(take.sweep);
  game.lying = game.lying.filter(id => !take.cards.includes(id));
  if (take.cards.includes(MATTA)) game.matta = [];
  game.take = null;
  game.phase = 'play';
  advance(game, name);
  return game;
}

export function proceed(game: Game, name: ScopaName): Game {
  if (game.phase !== 'called') return collect(game, name);
  game.call = null;
  game.phase = 'play';
  return game;
}
