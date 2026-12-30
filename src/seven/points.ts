import { card, cardAt, RANKS } from '../game/neapolitan.ts';

const FANTE = 8;
const HALF = 1;
const WHOLE = 2;
const HIGHEST = 7;
const PAIR = 2;

export const TARGET = HIGHEST * WHOLE + HALF;
export const WILD = cardAt(RANKS, 0);

const WORTHS: readonly number[] = [HALF, ...Array.from({ length: HIGHEST }, (_, index) => (index + 1) * WHOLE)];

export function halvesOf(cards: readonly number[]): number {
  const plain = cards.filter(id => id !== WILD).map(id => card(id).rank).reduce((sum, rank) => sum + (rank < FANTE ? rank * WHOLE : HALF), 0);
  if (plain === 0 || !cards.includes(WILD)) return plain + (cards.includes(WILD) ? HALF : 0);
  return plain + Math.max(HALF, ...WORTHS.filter(worth => plain + worth <= TARGET));
}

export function isBust(cards: readonly number[]): boolean {
  return halvesOf(cards) > TARGET;
}

export function isRoyal(cards: readonly number[]): boolean {
  return cards.length === PAIR && halvesOf(cards) === TARGET;
}

export function beatsBank(cards: readonly number[], bank: readonly number[]): boolean {
  const [own, held] = [halvesOf(cards), halvesOf(bank)];
  return held > TARGET || own > held || (own === held && isRoyal(cards) && !isRoyal(bank));
}

export function pointsOf(cards: readonly number[]): string {
  const halves = halvesOf(cards);
  const whole = Math.floor(halves / WHOLE);
  return `${whole === 0 ? '' : String(whole)}${halves % WHOLE === 0 ? '' : '½'}`;
}
