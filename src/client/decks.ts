import type { Streak } from '../social.ts';

export interface Deck {
  readonly folder: string;
  readonly region: string;
  readonly name: string;
  readonly days: number | null;
}

const DECK_KEY = 'scala40-deck';
const CLASSIC: Deck = { folder: 'napoletane', region: 'napoletane', name: 'classiche', days: null };

export const DECKS: readonly Deck[] = [
  CLASSIC,
  { folder: 'napoletane-limoni', region: 'napoletane', name: 'limoni', days: null },
  { folder: 'siciliane', region: 'siciliane', name: 'classiche', days: null },
  { folder: 'siciliane-carretto', region: 'siciliane', name: 'carretto', days: null },
  { folder: 'siciliane-blu', region: 'siciliane', name: 'blu', days: null },
  { folder: 'siciliane-maiolica', region: 'siciliane', name: 'maiolica', days: 0 },
  { folder: 'siciliane-notte', region: 'siciliane', name: 'notte', days: 3 },
  { folder: 'piacentine', region: 'piacentine', name: 'classiche', days: null },
  { folder: 'piacentine-farnese', region: 'piacentine', name: 'farnese', days: 2 },
  { folder: 'piacentine-cotto', region: 'piacentine', name: 'cotto', days: null },
];

const LONGEST = Math.max(...DECKS.map(({ days }) => days ?? 0));

export function deckNamed(folder: string | null): Deck | null {
  return DECKS.find(deck => deck.folder === folder) ?? null;
}

let chosen: Deck | null = null;

export function chosenDeck(): Deck {
  chosen ??= deckNamed(localStorage.getItem(DECK_KEY)) ?? CLASSIC;
  return chosen;
}

export function saveDeck(deck: Deck): void {
  chosen = deck;
  localStorage.setItem(DECK_KEY, deck.folder);
}

export function isOpen({ days }: Deck, streak: Streak | null): boolean {
  return days === null || (streak !== null && streak.best >= days);
}

export function condition({ days }: Deck, signed: boolean): string {
  if (days === null) return '';
  if (days === 0) return 'accedi';
  const played = `gioca ${String(days)} giorni di fila`;
  return signed ? played : `accedi e ${played}`;
}

export function allWon({ best }: Streak): boolean {
  return best >= LONGEST;
}

export function deckWon(before: number, { best }: Streak): Deck | null {
  return DECKS.find(({ days }) => days !== null && days > before && days <= best) ?? null;
}
