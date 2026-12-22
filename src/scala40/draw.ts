import { entry, present } from '../game/errors.ts';
import { shuffled } from '../game/random.ts';
import { settle } from './score.ts';
import type { Game } from './state.ts';
import { drawing, playing } from './turns.ts';

function refill(game: Game): void {
  if (game.stock.length > 0) return;
  const top = game.discard.pop();
  game.stock = shuffled(game.discard);
  game.discard = top === undefined ? [] : [top];
}

export function draw(game: Game, seat: number): void {
  const player = drawing(game, seat);
  refill(game);
  const id = game.stock.pop();
  if (id === undefined) {
    settle(game, null);
    return;
  }
  player.hand.push(id);
  game.phase = 'play';
}

export function take(game: Game, seat: number): void {
  const player = drawing(game, seat);
  const before = structuredClone(game);
  const id = game.discard.pop();
  if (id === undefined) throw new Error('the discard pile is empty');
  player.hand.push(id);
  game.taken = { card: id, before };
  game.phase = 'play';
}

export function undo(game: Game, seat: number): Game {
  playing(game, seat);
  const before = present(game.taken, 'non hai preso carte dal pozzo').before;
  const hand = entry(before.players, seat, 'player').hand;
  const draft = game.draft.map(group => ({ ...group, cards: group.cards.filter(id => hand.includes(id)) })).filter(group => group.cards.length > 0);
  return { ...before, places: game.places.slice(0, before.melds.length), draft };
}
