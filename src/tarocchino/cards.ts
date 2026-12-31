import type { Thrown } from '../game/trick.ts';
import { takerOf } from '../game/trick.ts';

const SUIT_NAMES = ['spade', 'coppe', 'bastoni', 'denari'] as const;
const LETTERS = ['S', 'C', 'B', 'D'] as const;
const LONG_FIRST = [6, 7, 8, 9, 10];
export const JACK = 11;
export const KNIGHT = 12;
export const QUEEN = 13;
export const KING = 14;
export const ACE = 1;
export const SUITS = [0, 1, 2, 3] as const;
export const TRUMP = 4;
const FOOL_SUIT = 5;
const FACES: ReadonlyMap<number, string> = new Map([[ACE, 'asso'], [JACK, 'fante'], [KNIGHT, 'cavallo'], [QUEEN, 'donna'], [KING, 're']]);
const POINTS: ReadonlyMap<number, number> = new Map([[JACK, 2], [KNIGHT, 3], [QUEEN, 4], [KING, 5]]);
const NUMBERED = ['amore', 'carro', 'tempra', 'giusta', 'forza', 'ruota', 'vecchio', 'traditore', 'morte', 'diavolo', 'saetta', 'stella'] as const;
const LOWEST_NUMBER = 5;
const MOORS = 4;
const GREATEST = 5;

export interface Card {
  readonly id: number;
  readonly suit: number;
  readonly rank: number;
  readonly strength: number;
  readonly points: number;
  readonly name: string;
  readonly file: string;
}

type Drawn = Omit<Card, 'id'>;

function suited(suit: (typeof SUITS)[number]): Drawn[] {
  const pips = suit % 2 === 0 ? [ACE, ...LONG_FIRST] : [...LONG_FIRST].reverse().concat(ACE);
  return [...pips, JACK, KNIGHT, QUEEN, KING].map((rank, strength): Drawn => ({
    suit, rank, strength, points: POINTS.get(rank) ?? 1, name: `${FACES.get(rank) ?? String(rank)} di ${SUIT_NAMES[suit]}`, file: `${LETTERS[suit]}${String(rank)}`,
  }));
}

function trump(rank: number, points: number, name: string, file: string): Drawn {
  return { suit: TRUMP, rank, strength: rank, points, name, file };
}

export const DECK: readonly Card[] = [
  ...SUITS.flatMap(suited),
  trump(1, GREATEST, 'bégato', 'begato'),
  ...Array.from({ length: MOORS }, (_, index) => trump(2, 1, 'moro', `moro${String(index + 1)}`)),
  ...NUMBERED.map((name, index) => trump(LOWEST_NUMBER + index, 1, `${String(LOWEST_NUMBER + index)}, ${name}`, name)),
  trump(17, 1, 'luna', 'luna'),
  trump(18, 1, 'sole', 'sole'),
  trump(19, GREATEST, 'mondo', 'mondo'),
  trump(20, GREATEST, 'angelo', 'angelo'),
  { suit: FOOL_SUIT, rank: 0, strength: 0, points: GREATEST, name: 'matto', file: 'matto' },
].map((card, id): Card => ({ id, ...card }));

export const IDS = DECK.map(({ id }) => id);

export function card(id: number): Card {
  const found = DECK[id];
  if (found === undefined) throw new Error(`there is no card ${String(id)}`);
  return found;
}

function fileId(name: string): number {
  const found = DECK.find(({ file }) => file === name);
  if (found === undefined) throw new Error(`there is no ${name}`);
  return found.id;
}

export const FOOL = fileId('matto');
export const BEGATO = fileId('begato');
export const ANGEL = fileId('angelo');
export const WORLD = fileId('mondo');
export const SUN = fileId('sole');
export const MOON = fileId('luna');
export const MOORISH: readonly number[] = DECK.filter(({ suit, rank }) => suit === TRUMP && rank === 2).map(({ id }) => id);
export const NUMBERS: readonly number[] = DECK.filter(({ suit, rank }) => suit === TRUMP && rank >= LOWEST_NUMBER && rank <= 16).map(({ id }) => id).reverse();

export function cardAt(rank: number, suit: number): number {
  const found = DECK.find(one => one.suit === suit && one.rank === rank);
  if (found === undefined) throw new Error(`there is no ${String(rank)} of suit ${String(suit)}`);
  return found.id;
}

export function suitOf(id: number): number {
  return card(id).suit;
}

export function suitName(suit: number): string {
  return SUIT_NAMES[suit as (typeof SUITS)[number]];
}

export function tops(challenger: number, held: number): boolean {
  if (challenger === FOOL) return false;
  if (held === FOOL) return true;
  const [one, other] = [card(challenger), card(held)];
  if (one.suit !== other.suit) return one.suit === TRUMP;
  return one.strength > other.strength || (one.suit === TRUMP && one.strength === other.strength);
}

export function holder(trick: readonly Thrown[]): Thrown | null {
  return takerOf(trick, tops);
}

export function ledIn(trick: readonly Thrown[]): number | null {
  return trick.find(({ card: id }) => id !== FOOL)?.card ?? null;
}

export function playable(hand: readonly number[], trick: readonly Thrown[]): number[] {
  const led = ledIn(trick);
  if (led === null) return [...hand];
  const following = [suitOf(led), TRUMP].map(suit => hand.filter(id => suitOf(id) === suit)).find(ids => ids.length > 0);
  return following === undefined ? [...hand] : hand.filter(id => id === FOOL || following.includes(id));
}

export function duty(hand: readonly number[], trick: readonly Thrown[]): string | null {
  const led = ledIn(trick);
  if (led === null) return null;
  const suit = suitOf(led);
  if (hand.some(id => suitOf(id) === suit)) return suit === TRUMP ? 'giocare un trionfo' : `rispondere a ${suitName(suit)}`;
  return hand.some(id => suitOf(id) === TRUMP) ? 'giocare un trionfo' : null;
}

export function pointsIn(ids: readonly number[]): number {
  return ids.reduce((total, id) => total + card(id).points, 0) - Math.floor(ids.length / 2);
}

export function discardable(id: number): boolean {
  return card(id).points < GREATEST;
}
