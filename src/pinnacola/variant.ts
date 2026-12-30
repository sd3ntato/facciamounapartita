import { ACE, CARDS, DECK, DEUCE, HIGH_ACE, isPinella } from '../game/french.ts';
import { type Runs, runsOn } from '../scala40/runs.ts';

const PINNACOLA_ROW = 7;
const SESTA = 6;
const WITHOUT_DEUCES = 13;

export const TARGET = 1500;

export interface Variant {
  readonly name: 'pinnacola' | 'pinella';
  readonly cards: readonly number[];
  readonly low: number;
  readonly longest: number;
  readonly row: number;
  readonly runs: Runs;
  readonly jokerSets: boolean;
  readonly freeClosing: boolean;
  readonly duelTarget: number;
  readonly lowestHigh: number;
  readonly pokersByCards: boolean;
  readonly doubles: 'clean' | 'all';
  readonly nothingLaid: number | null;
  readonly worth: { readonly row: number; readonly poker: number };
}

export const PINNACOLA: Variant = {
  name: 'pinnacola',
  cards: DECK.map(({ id }) => id),
  low: ACE,
  longest: HIGH_ACE,
  row: PINNACOLA_ROW,
  runs: runsOn({ low: ACE, longest: HIGH_ACE }),
  jokerSets: true,
  freeClosing: false,
  duelTarget: 1000,
  lowestHigh: 6,
  pokersByCards: false,
  doubles: 'all',
  nothingLaid: null,
  worth: { row: 120, poker: 60 },
};

export const PINELLA: Variant = {
  name: 'pinella',
  cards: CARDS.filter(held => held.kind === 'joker' || held.rank !== DEUCE).map(({ id }) => id),
  low: DEUCE,
  longest: WITHOUT_DEUCES,
  row: SESTA,
  runs: runsOn({ low: DEUCE, longest: WITHOUT_DEUCES }),
  jokerSets: false,
  freeClosing: true,
  duelTarget: TARGET,
  lowestHigh: 7,
  pokersByCards: true,
  doubles: 'clean',
  nothingLaid: 200,
  worth: { row: 40, poker: 30 },
};

export function takenFromRivals(wild: number): boolean {
  return !isPinella(wild);
}
