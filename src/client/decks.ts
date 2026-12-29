import type { Streak } from '../social.ts';

export interface Deck {
  readonly folder: string;
  readonly region: string;
  readonly name: string;
  readonly days: number | null;
}

export interface Family {
  readonly name: string;
  readonly key: string;
  readonly classic: Deck;
  readonly decks: readonly Deck[];
  readonly samples: readonly string[];
  readonly height: number;
}

const NEAPOLITAN: Deck = { folder: 'napoletane', region: 'napoletane', name: 'classiche', days: null };
const ENGLISH: Deck = { folder: 'cards', region: 'francesi', name: 'classiche', days: null };

export const ITALIAN: Family = {
  name: 'italiane',
  key: 'scala40-deck',
  classic: NEAPOLITAN,
  decks: [
    NEAPOLITAN,
    { folder: 'napoletane-limoni', region: 'napoletane', name: 'limoni', days: null },
    { folder: 'siciliane', region: 'siciliane', name: 'classiche', days: null },
    { folder: 'siciliane-carretto', region: 'siciliane', name: 'carretto', days: null },
    { folder: 'siciliane-blu', region: 'siciliane', name: 'blu', days: null },
    { folder: 'siciliane-maiolica', region: 'siciliane', name: 'maiolica', days: 0 },
    { folder: 'siciliane-notte', region: 'siciliane', name: 'notte', days: 3 },
    { folder: 'piacentine', region: 'piacentine', name: 'classiche', days: null },
    { folder: 'piacentine-farnese', region: 'piacentine', name: 'farnese', days: 2 },
    { folder: 'piacentine-cotto', region: 'piacentine', name: 'cotto', days: null },
  ],
  samples: ['D10', 'C1', 'S8'],
  height: 484,
};

export const FRENCH: Family = {
  name: 'francesi',
  key: 'scala40-french-deck',
  classic: ENGLISH,
  decks: [
    ENGLISH,
    { folder: 'francesi-salotto', region: 'francesi', name: 'salotto', days: null },
    { folder: 'francesi-colori', region: 'francesi', name: '4 colori', days: null },
    { folder: 'francesi-minimale', region: 'francesi', name: 'minimale', days: null },
    { folder: 'francesi-bottega', region: 'francesi', name: 'bottega', days: null },
    { folder: 'francesi-cotto', region: 'francesi', name: 'cotto', days: null },
    { folder: 'francesi-giardino', region: 'francesi', name: 'giardino', days: null },
    { folder: 'francesi-teatro', region: 'francesi', name: 'teatro', days: null },
    { folder: 'francesi-bordo', region: 'francesi', name: 'bordò', days: null },
    { folder: 'francesi-animali', region: 'francesi', name: 'animali', days: null },
    { folder: 'francesi-liberty', region: 'francesi', name: 'liberty', days: null },
    { folder: 'francesi-maiolica', region: 'francesi', name: 'maiolica', days: 0 },
    { folder: 'francesi-deco', region: 'francesi', name: 'déco', days: 2 },
    { folder: 'francesi-notte', region: 'francesi', name: 'notte', days: 3 },
  ],
  samples: ['KH', 'AC', '7D'],
  height: 436,
};

export const FAMILIES: readonly Family[] = [ITALIAN, FRENCH];
export const DECKS: readonly Deck[] = FAMILIES.flatMap(({ decks }) => decks);

const LONGEST = Math.max(...DECKS.map(({ days }) => days ?? 0));

export function deckNamed(folder: string | null): Deck | null {
  return DECKS.find(deck => deck.folder === folder) ?? null;
}

export function familyOf(deck: Deck): Family {
  const family = FAMILIES.find(({ decks }) => decks.includes(deck));
  if (family === undefined) throw new Error(`the deck ${deck.folder} has no family`);
  return family;
}

export function chosenDeck({ key, classic, decks }: Family): Deck {
  const folder = localStorage.getItem(key);
  return decks.find(deck => deck.folder === folder) ?? classic;
}

export function saveDeck(deck: Deck): void {
  localStorage.setItem(familyOf(deck).key, deck.folder);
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

export function decksWon(before: number, { best }: Streak): readonly Deck[] {
  return FAMILIES.flatMap(({ decks }) => decks.find(({ days }) => days !== null && days > before && days <= best) ?? []);
}
