import { ACE, ANGEL, BEGATO, cardAt, FOOL, JACK, KING, KNIGHT, MOON, MOORISH, NUMBERS, QUEEN, SUITS, SUN, WORLD } from './cards.ts';

export interface Meld {
  readonly kind: 'tarocchi' | 're' | 'donne' | 'cavalli' | 'fanti' | 'grande' | 'mori' | 'assi' | 'spade' | 'coppe' | 'bastoni' | 'denari';
  readonly size: number;
  readonly points: number;
}

export interface Melds {
  readonly sets: readonly Meld[];
  readonly rows: readonly Meld[];
  readonly points: number;
}

type Set = readonly [Meld['kind'], readonly number[], number];

const WILD: readonly number[] = [FOOL, BEGATO];
const HIGH: readonly number[] = [WORLD, SUN, MOON];
const MANY = 3;
const STEP = 5;
const SETS: readonly Set[] = [
  ['tarocchi', [ANGEL, WORLD, BEGATO, FOOL], 36],
  ['re', SUITS.map(suit => cardAt(KING, suit)), 34],
  ['donne', SUITS.map(suit => cardAt(QUEEN, suit)), 28],
  ['cavalli', SUITS.map(suit => cardAt(KNIGHT, suit)), 26],
  ['fanti', SUITS.map(suit => cardAt(JACK, suit)), 24],
];
const ACES = SUITS.map(suit => cardAt(ACE, suit));
const SUITED: readonly Meld['kind'][] = ['spade', 'coppe', 'bastoni', 'denari'];

function row(kind: Meld['kind'], size: number): Meld[] {
  return size < MANY ? [] : [{ kind, size, points: STEP * (size - 1) }];
}

function setsIn(owned: ReadonlySet<number>): Meld[] {
  return SETS.flatMap(([kind, cards, worth]): Meld[] => {
    const size = cards.filter(id => owned.has(id)).length;
    return size < MANY ? [] : [{ kind, size, points: size === cards.length ? worth : worth / 2 }];
  });
}

function grande(owned: ReadonlySet<number>, wild: number): Meld[] {
  const high = HIGH.filter(id => owned.has(id));
  if (!owned.has(ANGEL) || high.length === 0 || high.length + wild < 2) return [];
  let left = wild - (high.length === 1 ? 1 : 0);
  let bridged = high.length === 1 && high[0] === WORLD;
  let size = 1 + high.length;
  for (const id of NUMBERS) {
    if (owned.has(id)) {
      size += 1;
      bridged = false;
    } else if (left > 0 && !bridged) {
      left -= 1;
      bridged = true;
    } else return row('grande', size + wild);
  }
  return row('grande', size + wild + MOORISH.filter(id => owned.has(id)).length);
}

function alike(kind: Meld['kind'], cards: readonly number[], owned: ReadonlySet<number>, wild: number): Meld[] {
  const real = cards.filter(id => owned.has(id)).length;
  return real < 2 ? [] : row(kind, real + wild);
}

function suitRow(suit: (typeof SUITS)[number], owned: ReadonlySet<number>, wild: number): Meld[] {
  const real = [QUEEN, KNIGHT, JACK].filter(rank => owned.has(cardAt(rank, suit))).length;
  if (!owned.has(cardAt(KING, suit)) || real === 0 || real + wild < 2) return [];
  return SUITED.flatMap((kind, index) => (index === suit ? row(kind, 1 + real + wild + (owned.has(cardAt(ACE, suit)) ? 1 : 0)) : []));
}

function summed(melds: readonly Meld[]): number {
  return melds.reduce((total, { points }) => total + points, 0) * (melds.length >= MANY ? 2 : 1);
}

export function meldsIn(ids: readonly number[]): Melds {
  const owned = new Set(ids);
  const wild = WILD.filter(id => owned.has(id)).length;
  const sets = setsIn(owned);
  const rows = [...grande(owned, wild), ...SUITS.flatMap(suit => suitRow(suit, owned, wild)), ...alike('mori', MOORISH, owned, wild), ...alike('assi', ACES, owned, wild)];
  return { sets, rows, points: summed(sets) + summed(rows) };
}

export function setPoints({ sets }: Melds): number {
  return summed(sets);
}

export function rowPoints({ rows }: Melds): number {
  return summed(rows);
}
