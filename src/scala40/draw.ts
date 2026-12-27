import { present } from '../game/errors.ts';
import { lifted } from '../game/laid.ts';
import { shuffledAs } from '../game/random.ts';
import { settle } from './score.ts';
import type { Game } from './state.ts';
import { drawing, playing } from './turns.ts';

function refill(game: Game): void {
  if (game.stock.length > 0) return;
  const top = game.discard.pop();
  game.stock = shuffledAs(game.discard, `${game.seed} ${game.discard.join()}`);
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
  const { before, card } = present(game.taken, 'non hai preso carte dal pozzo');
  return { ...before, places: game.places.slice(0, before.melds.length), draft: lifted(game.draft, [card]) };
}
