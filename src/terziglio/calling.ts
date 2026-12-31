import { entry, refuse } from '../game/errors.ts';
import { type Contract, CONTRACTS } from './moves.ts';
import type { Best, Game } from './state.ts';

export const BURIED = 4;

export function contractsOver(best: Best | null): Contract[] {
  return CONTRACTS.slice(best === null ? 0 : CONTRACTS.indexOf(best.contract) + 1);
}

function callerIn({ best }: Game): Best {
  if (best === null) throw new Error('nobody has called');
  return best;
}

function begin(game: Game): void {
  const { seat, contract } = callerIn(game);
  game.phase = 'play';
  game.turn = contract === 'solissimo' ? seat : (game.dealer + 1) % game.players.length;
}

function reveal(game: Game): void {
  game.monte = [...game.stock];
  game.phase = 'monte';
}

function advance(game: Game, seat: number): void {
  const { best, players } = game;
  if (seat !== game.dealer && best?.contract !== 'solissimo') {
    game.turn = (seat + 1) % players.length;
    return;
  }
  if (best === null) {
    game.phase = 'passed';
    return;
  }
  game.turn = best.seat;
  if (best.contract === 'chiamo') game.phase = 'ask';
  else if (best.contract === 'solo') reveal(game);
  else begin(game);
}

export function pass(game: Game, seat: number): void {
  entry(game.players, seat, 'player').passed = true;
  advance(game, seat);
}

export function bid(game: Game, seat: number, contract: Contract): void {
  refuse(!contractsOver(game.best).includes(contract), 'devi dire di più di chi ha già parlato');
  game.best = { seat, contract };
  entry(game.players, seat, 'player').offer = contract;
  advance(game, seat);
}

export function ask(game: Game, seat: number, card: number): void {
  const player = entry(game.players, seat, 'player');
  refuse(player.hand.includes(card), 'quella carta ce l’hai già');
  const holder = game.players.findIndex(({ hand }) => hand.includes(card));
  game.asked = { card, holder: holder < 0 ? null : holder };
  if (holder < 0) {
    reveal(game);
    return;
  }
  const other = entry(game.players, holder, 'player');
  other.hand = other.hand.filter(id => id !== card);
  player.hand = [...player.hand, card];
  game.phase = 'repay';
}

export function repay(game: Game, seat: number, card: number): void {
  const player = entry(game.players, seat, 'player');
  const holder = game.asked?.holder ?? null;
  if (holder === null) throw new Error('nobody gave a card');
  refuse(!player.hand.includes(card), 'quella carta non è nella tua mano');
  refuse(card === game.asked?.card, 'non puoi ridare la carta che hai chiesto');
  player.hand = player.hand.filter(id => id !== card);
  entry(game.players, holder, 'player').hand.push(card);
  reveal(game);
}

export function pickUp(game: Game): Game {
  const { seat } = callerIn(game);
  entry(game.players, seat, 'player').hand.push(...game.monte);
  game.stock = [];
  game.turn = seat;
  game.phase = 'bury';
  return game;
}

export function bury(game: Game, seat: number, cards: readonly number[]): void {
  const player = entry(game.players, seat, 'player');
  refuse(new Set(cards).size !== BURIED, `devi scartarne ${String(BURIED)}`);
  refuse(!cards.every(id => player.hand.includes(id)), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(id => !cards.includes(id));
  game.stock = [...cards];
  begin(game);
}
