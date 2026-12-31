import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import { card, DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import type { Game, Lane } from './state.ts';

const FIRST = 2;
const DEALS = 3;
const IDS = DECK.map(({ id }) => id);

export function dealsIn({ quick, players }: Pick<Game, 'quick'> & { readonly players: readonly unknown[] }): number {
  return players.length * (quick ? 1 : DEALS);
}

export function laneFor(id: number, seats: number): Lane {
  return { card: id, fate: 'open', bets: Array.from({ length: seats }, () => 0) };
}

export function solventFrom({ players }: Game, wanted: number): number {
  const found = players.map((_, step) => (wanted + step) % players.length).find(seat => entry(players, seat, 'player').chips > 0);
  if (found === undefined) throw new Error('nobody can keep the bank');
  return found;
}

function dealHand(game: Game, cards: readonly number[]): Game {
  const [one, other] = cards.slice(-FIRST);
  if (one === undefined || other === undefined) throw new Error('there is nothing left to deal');
  if (card(one).rank === card(other).rank) return dealHand(game, shuffledAs(cards, cards.join()));
  for (const player of game.players) player.said = null;
  const lanes = [other, one].map(id => laneFor(id, game.players.length));
  return Object.assign(game, { stock: cards.slice(0, -FIRST), lanes, bank: null, gone: [], event: 'dealt', drawn: game.drawn + 1, before: game.players.map(({ chips }) => chips), phase: 'stake', turn: solventFrom(game, nextDealer(game)), result: null });
}

export function dealAgain(game: Game): Game {
  const laid = [...game.stock, ...game.lanes.map(lane => lane.card), ...game.gone];
  const cards = shuffledAs(IDS, `${laid.join()} ${String(game.deal)}`);
  game.deal += 1;
  return dealHand(game, cards);
}

function begun(seats: number, quick: boolean, shuffle: Shuffle, dealer: number): Game {
  const players = Array.from({ length: seats }, () => ({ chips: CHIPS, said: null }));
  return dealHand({ players, quick, last: false, deal: 1, dealer, turn: dealer, phase: 'stake', stock: [], lanes: [], bank: null, gone: [], event: 'dealt', drawn: 0, before: [], result: null, outcome: null, ready: [] }, shuffle(IDS));
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return begun(seats, quick, shuffle, seats - 1);
}

export function untouched({ deal, drawn, players }: Pick<Game, 'deal' | 'drawn'> & { readonly players: readonly { readonly said: number | null }[] }): boolean {
  return deal === 1 && drawn === 1 && players.every(({ said }) => said === null);
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.length, game.quick, shuffle, nextDealer(game));
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => rematch(game, shuffle));
}
