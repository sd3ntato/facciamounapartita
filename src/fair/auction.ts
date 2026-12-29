import { entry, refuse } from '../game/errors.ts';
import type { Raise } from '../stoppa/moves.ts';
import { isHidden, LOT } from './course.ts';
import type { Game, Lot } from './state.ts';

function lotOf({ lot }: Game): Lot {
  if (lot === null) throw new Error('nothing is up for auction');
  return lot;
}

export function after(seat: number, seats: number): number[] {
  return Array.from({ length: seats }, (_, step) => (seat + step + 1) % seats);
}

function advance(game: Game, seat: number): void {
  const { best, out, seller } = lotOf(game);
  const next = after(seat, game.players.length).find(other => other !== best?.seat && other !== seller && !out.includes(other) && entry(game.players, other, 'player').chips > (best?.amount ?? 0));
  if (next === undefined) game.phase = 'sold';
  else game.turn = next;
}

function auction(game: Game, lot: Pick<Lot, 'cards' | 'hidden' | 'seller'>, caller: number): void {
  game.lot = { ...lot, best: null, out: [] };
  game.phase = 'bid';
  advance(game, caller);
}

export function openLot(game: Game): void {
  const caller = (game.dealer + game.lots) % game.players.length;
  game.lots += 1;
  auction(game, { cards: game.stock.splice(-LOT), hidden: isHidden(game.lots), seller: null }, caller);
}

export function offer(game: Game, seat: number, card: number): void {
  refuse(!entry(game.players, seat, 'player').hand.includes(card), 'quella carta non è nella tua mano');
  auction(game, { cards: [card], hidden: false, seller: seat }, seat);
}

export function leave(game: Game, seat: number): void {
  lotOf(game).out.push(seat);
  advance(game, seat);
}

export function raise(game: Game, seat: number, by: Raise): void {
  const lot = lotOf(game);
  const amount = (lot.best?.amount ?? 0) + by;
  refuse(amount > entry(game.players, seat, 'player').chips, 'non hai abbastanza fiches');
  lot.best = { seat, amount };
  advance(game, seat);
}

export function handOver(game: Game): void {
  const { best, cards, seller } = lotOf(game);
  game.lot = null;
  if (best === null) return;
  const buyer = entry(game.players, best.seat, 'player');
  buyer.chips -= best.amount;
  buyer.hand.push(...cards);
  if (seller === null) {
    game.pot += best.amount;
    return;
  }
  const from = entry(game.players, seller, 'player');
  from.chips += best.amount;
  from.hand = from.hand.filter(id => !cards.includes(id));
}
