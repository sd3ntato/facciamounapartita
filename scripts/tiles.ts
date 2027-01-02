import { TITLES } from '../src/game/kin.ts';
import { PAIRED, paired } from '../src/game/pairing.ts';
import type { GameName } from '../src/game/rules.ts';
import { sizesOf } from '../src/game/seating.ts';
import { DECKS, PAGES } from './pages.ts';

type Cards = readonly [string, string, string];

export interface Tile {
  readonly path: string;
  readonly title: string;
  readonly deck: keyof typeof DECKS;
  readonly cards: Cards;
  readonly note: string;
}

const COMPANY = 'con gli amici, contro il computer o con chi cerca una partita';

const FLAVOURS: Partial<Readonly<Record<GameName, string>>> = {
  stoppa: 'con le fiches finte',
  scopa: 'classica o a 15',
  cirulla: 'la scopa genovese',
  terziglio: 'col tressette o con i tarocchi',
  'la-fiera': 'con le fiches finte',
  bestia: 'con le fiches finte',
  'sette-e-mezzo': 'con le fiches finte',
  'ramino-pokerato': 'con le fiches finte',
  zecchinetta: 'con le fiches finte',
  telesina: 'con le fiches finte',
};

const SOLITAIRES = {
  solitario: { path: 'solitario', title: 'solitario di Napoleone', deck: 'neapolitan', cards: ['B1', 'S10', 'D9'], note: 'da solo, con le carte napoletane' },
  piramide: { path: 'solitario/piramide', title: 'solitario piramide', deck: 'neapolitan', cards: ['D4', 'C10', 'B6'], note: 'da solo, con le carte napoletane' },
  spider: { path: 'solitario/spider', title: 'solitario spider', deck: 'french', cards: ['KS', 'QS', 'JS'], note: 'da solo, con 1, 2 o 4 semi' },
} as const satisfies Readonly<Record<string, Tile>>;

type Listed = GameName | keyof typeof SOLITAIRES;

const HOME: readonly Listed[] = ['scala40', 'briscola', 'scopa', 'burraco', 'solitario', 'tressette', 'asso-piglia-tutto', 'tressette-a-perdere', 'ramino', 'scopone-scientifico', 'stoppa', 'cirulla', 'rubamazzo', 'la-fiera', 'machiavelli', 'pinnacola', 'canasta', 'marafone', 'bestia', 'sette-e-mezzo', 'cucu', 'dubito', 'pinella', 'ramino-pokerato', 'asino', 'uomo-nero', 'peppa-tencia', 'trentuno', 'zecchinetta', 'telesina', 'terziglio', 'belote', 'tarocchino', 'piramide', 'spider'];

function isSolitaire(listed: Listed): listed is keyof typeof SOLITAIRES {
  return Object.hasOwn(SOLITAIRES, listed);
}

export function howMany(game: GameName): string {
  if (game === 'briscola') return 'in 2, in 3, in 4 a coppie o in 5 a chiamata';
  const sizes = sizesOf(game).map(size => `in ${String(size)}`);
  const last = sizes.pop();
  if (last === undefined) throw new Error(`nobody can play ${game}`);
  const ending = paired(game) && last === `in ${String(PAIRED)}` ? ' a coppie' : game === 'tressette-a-perdere' ? ' ognuno per sé' : '';
  return `${sizes.length === 0 ? '' : `${sizes.join(', ')} o `}${last}${ending}`;
}

export function tileOf(listed: Listed): Tile {
  if (isSolitaire(listed)) return SOLITAIRES[listed];
  const { deck, cards } = PAGES[listed];
  const shown: Cards = listed === 'scala40' ? ['10H', 'JH', 'QH'] : cards;
  return { path: listed, title: TITLES[listed].toLowerCase(), deck, cards: shown, note: [FLAVOURS[listed], howMany(listed), COMPANY].filter(part => part !== undefined).join(', ') };
}

export function fanOf({ deck, cards }: Pick<Tile, 'deck' | 'cards'>): string {
  const { folder, type, size } = DECKS[deck];
  return `<span class="fan" aria-hidden="true">${cards.map(card => `<img src="/${folder}/${card}.${type}" alt="" ${size}>`).join('')}</span>`;
}

function drawn({ path, title, deck, cards, note }: Tile): string {
  return `<a href="/${path}">${fanOf({ deck, cards })}<span>${title}</span><span class="quiet small">${note}</span></a>`;
}

function chips(): string {
  return '<a href="/fiches"><span class="fan" aria-hidden="true"><img class="sketch" src="/fiches.svg" alt="" width="96" height="96"></span><span>fiches</span><span class="quiet small">per giocare dal vivo quando avete solo le carte</span></a>';
}

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z"/></svg>';

function starred(tile: string, { path, title }: Pick<Tile, 'path' | 'title'>): string {
  return `<div data-path="${path}">${tile}<button class="star" type="button" aria-pressed="false" aria-label="${title} tra i preferiti" title="preferito">${STAR}</button></div>`;
}

export function homeTiles(): string {
  return [...HOME.map(tileOf).map(tile => starred(drawn(tile), tile)), starred(chips(), { path: 'fiches', title: 'fiches' })].join('\n');
}
