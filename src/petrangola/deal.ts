import { nextAlive } from '../game/alive.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import { HAND } from './moves.ts';
import type { Game, Player } from './state.ts';

const LIVES = 3;
const QUICK_LIVES = 1;
const IDS = DECK.map(({ id }) => id);

function dealHand(game: Game): Game {
  for (const player of game.players) Object.assign(player, { hand: player.lives > 0 ? game.stock.splice(-HAND) : [], said: null });
  return Object.assign(game, { monte: game.stock.splice(-HAND), turn: game.dealer, plays: 0, phase: 'peek', knocker: null, barter: null, result: null });
}

export function dealAgain(game: Game): Game {
  game.stock = shuffledAs(IDS, `${[...game.stock, ...game.monte, ...game.players.flatMap(({ hand }) => hand)].join(' ')} ${String(game.deal)}`);
  game.deal += 1;
  game.dealer = nextAlive(game, game.dealer);
  return dealHand(game);
}

function begun(seats: number, quick: boolean, shuffle: Shuffle, dealer: number): Game {
  const players = Array.from({ length: seats }, (): Player => ({ hand: [], lives: quick ? QUICK_LIVES : LIVES, said: null }));
  return dealHand({ players, quick, last: false, deal: 1, dealer, turn: dealer, plays: 0, phase: 'peek', monte: [], knocker: null, barter: null, stock: shuffle(IDS), result: null, outcome: null, ready: [] });
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return begun(seats, quick, shuffle, seats - 1);
}

export function untouched({ deal, phase }: Pick<Game, 'deal' | 'phase'>): boolean {
  return deal === 1 && phase === 'peek';
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.length, game.quick, shuffle, nextDealer(game));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => rematch(game, shuffle));
}
