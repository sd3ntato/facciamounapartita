import { nextAlive } from '../game/alive.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { card, DECK, RANKS } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import type { Game, Player } from './state.ts';

const LIVES = 5;
const QUICK_LIVES = 3;

export function livesFor(quick: boolean): number {
  return quick ? QUICK_LIVES : LIVES;
}

export function isCucu(id: number): boolean {
  return card(id).rank === RANKS;
}

export function takeCard(game: Game): number {
  const [drawn] = game.stock.splice(-1);
  if (drawn === undefined) throw new Error('there is nothing left to deal');
  return drawn;
}

export function dealHand(game: Game): Game {
  for (const player of game.players) Object.assign(player, { card: player.lives > 0 ? takeCard(game) : null, said: null, taken: null });
  return Object.assign(game, { turn: nextAlive(game, game.dealer), phase: 'play', result: null });
}

export function dealAgain(game: Game): Game {
  const cards = [...game.stock, ...DECK.map(({ id }) => id).filter(id => !game.stock.includes(id))];
  game.stock = shuffledAs(cards, `${cards.join(' ')} ${String(game.deal)}`);
  game.deal += 1;
  game.dealer = nextAlive(game, game.dealer);
  return dealHand(game);
}

function begun(seats: number, quick: boolean, shuffle: Shuffle, dealer: number): Game {
  const players = Array.from({ length: seats }, (): Player => ({ card: null, lives: livesFor(quick), said: null, taken: null }));
  return dealHand({ players, quick, last: false, deal: 1, dealer, turn: dealer, phase: 'play', stock: shuffle(DECK.map(({ id }) => id)), result: null, outcome: null, ready: [] });
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return begun(seats, quick, shuffle, seats - 1);
}

export function untouched({ deal, phase, players }: { readonly deal: number; readonly phase: string; readonly players: readonly Pick<Player, 'said'>[] }): boolean {
  return deal === 1 && phase === 'play' && players.every(({ said }) => said === null);
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.length, game.quick, shuffle, nextDealer(game));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => rematch(game, shuffle));
}
