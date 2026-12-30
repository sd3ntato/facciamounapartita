import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import { ANTE, HAND } from './stakes.ts';
import type { Game, Player } from './state.ts';

function opened(game: Game, cards: readonly number[]): Game {
  const stock = [...cards];
  for (const player of game.players) {
    const ante = Math.min(ANTE, player.chips);
    Object.assign(player, { hand: stock.splice(-HAND), chips: player.chips - ante, tricks: 0, standing: 'waiting', changed: false });
    game.pot += ante;
  }
  const trump = entry(stock.splice(-1), 0, 'trump');
  return Object.assign(game, { stock, trump, turn: nextDealer(game), phase: 'speak', trick: [], gone: [], result: null });
}

function begun(chips: readonly number[], quick: boolean, round: number, dealer: number, pot: number, shuffle: Shuffle): Game {
  const deck = shuffle(DECK.map(({ id }) => id));
  const players = chips.map((before): Player => ({ hand: [], chips: before, tricks: 0, standing: 'waiting', changed: false, falls: 0, before }));
  return opened({ players, quick, round, deck, deal: 1, dealer, turn: dealer, phase: 'speak', stock: [], trump: 0, pot, trick: [], gone: [], result: null, outcome: null, ready: [] }, deck);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return begun(Array.from({ length: seats }, () => CHIPS), quick, 1, seats - 1, 0, shuffle);
}

export function dealAgain(game: Game): Game {
  game.dealer = nextDealer(game);
  game.deal += 1;
  return opened(game, shuffledAs(game.deck, `${game.deck.join(' ')} ${String(game.deal)}`));
}

export function untouched({ deal, phase, players }: { readonly deal: number; readonly phase: string; readonly players: readonly Pick<Player, 'standing'>[] }): boolean {
  return deal === 1 && phase === 'speak' && players.every(({ standing }) => standing === 'waiting');
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => begun(game.players.map(({ chips }) => chips), game.quick, game.round + 1, nextDealer(game), game.pot, shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.map(() => CHIPS), game.quick, 1, nextDealer(game), 0, shuffle);
}
