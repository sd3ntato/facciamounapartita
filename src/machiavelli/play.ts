import { invalid, refuse } from '../game/errors.ts';
import { cardsOf, type Draft } from '../game/laid.ts';
import { makeMeld } from '../scala40/combine.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import { type Game, type Player, playerAt } from './state.ts';

export const UNSOUND = 'sul tavolo c’è una combinazione non valida';

function acting(game: Game, seat: number): Player {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase === 'scored', 'la mano è finita');
  refuse(game.turn !== seat, 'non è il tuo turno');
  return playerAt(game, seat);
}

export function sound(groups: readonly Pick<Draft, 'cards'>[]): boolean {
  return groups.every(({ cards }) => makeMeld(cards) !== null);
}

function stage(game: Game, seat: number, groups: readonly Draft[]): void {
  const { hand } = acting(game, seat);
  const cards = cardsOf(groups);
  const laid = cardsOf(game.settled);
  if (new Set(groups.map(({ key }) => key)).size !== groups.length || groups.some(group => group.cards.length === 0) || new Set(cards).size !== cards.length) throw invalid();
  refuse(laid.some(id => !cards.includes(id)), 'le carte del tavolo restano sul tavolo');
  refuse(cards.some(id => !laid.includes(id) && !hand.includes(id)), 'quelle carte non sono in mano');
  game.draft = groups.map(({ key, cards: held, at }) => ({ key, cards: [...held], at }));
}

function follow(game: Game): void {
  game.settled = game.draft;
  game.turn = (game.turn + 1) % game.players.length;
}

function draw(game: Game, seat: number): void {
  const player = acting(game, seat);
  if (!sound(game.draft) || cardsOf(game.draft).length > cardsOf(game.settled).length) game.draft = game.settled;
  const id = game.stock.pop();
  if (id !== undefined) player.hand.push(id);
  game.passes = id === undefined ? game.passes + 1 : 0;
  if (game.passes === game.players.length) settle(game, null);
  else follow(game);
}

function done(game: Game, seat: number): void {
  const player = acting(game, seat);
  const laid = cardsOf(game.draft);
  const left = player.hand.filter(id => !laid.includes(id));
  refuse(left.length === player.hand.length, 'per finire il turno cala almeno una carta, oppure pesca');
  refuse(!sound(game.draft), UNSOUND);
  player.hand = left;
  game.passes = 0;
  follow(game);
  if (left.length === 0) settle(game, seat);
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'stage': stage(game, seat, move.groups); return game;
    case 'draw': draw(game, seat); return game;
    case 'done': done(game, seat); return game;
  }
}
