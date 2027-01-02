import type { GameName } from '../src/game/rules.ts';
import { type Language, LANGUAGES } from '../src/languages.ts';

export const SITE = 'https://facciamounapartita.it';

export type Foreign = Exclude<Language, 'it'>;
type Part = '' | '/regole' | '/strategia';

export type Place = Readonly<Record<'language' | 'locale' | 'home' | 'address' | 'rules' | 'lessons' | 'donations' | 'privacy' | 'alternates' | 'tongue', string>>;

interface Country {
  readonly name: string;
  readonly locale: string;
  readonly home: string;
  readonly folder: string;
  readonly parts: Readonly<Record<Part, string>>;
  readonly donations: string;
  readonly privacy: string;
}

const COUNTRIES: Readonly<Record<Language, Country>> = {
  it: { name: 'italiano', locale: 'it_IT', home: '/', folder: '', parts: { '': '', '/regole': '/regole', '/strategia': '/strategia' }, donations: '/donazioni', privacy: '/privacy' },
  en: { name: 'English', locale: 'en_GB', home: '/en', folder: '/en', parts: { '': '', '/regole': '/rules', '/strategia': '/strategy' }, donations: '/en/donate', privacy: '/en/privacy' },
  fr: { name: 'français', locale: 'fr_FR', home: '/fr', folder: '/fr', parts: { '': '', '/regole': '/regles', '/strategia': '/strategie' }, donations: '/fr/dons', privacy: '/fr/confidentialite' },
};

export const ABROAD = { en: ['scopa', 'briscola', 'belote'], fr: ['belote'] } as const satisfies Readonly<Record<Foreign, readonly GameName[]>>;

function played(language: Language, game: GameName): boolean {
  const games: readonly GameName[] = language === 'it' ? [game] : ABROAD[language];
  return games.includes(game);
}

export function addressIn(language: Language, game: GameName, part: Part): string {
  const { folder, parts } = COUNTRIES[language];
  return `${folder}/${game}${parts[part]}`;
}

export function donationsIn(language: Language): string {
  return COUNTRIES[language].donations;
}

function alternates(game: GameName, part: Part): string {
  const spoken = LANGUAGES.filter(language => played(language, game));
  if (spoken.length === 1) return '';
  const known = spoken.map((language): readonly [string, string] => [language, addressIn(language, game, part)]);
  const others = addressIn(played('en', game) ? 'en' : 'it', game, part);
  return [...known, ['x-default', others] as const].map(([language, address]) => `\n<link rel="alternate" hreflang="${language}" href="${SITE}${address}">`).join('');
}

export function placeIn(language: Language, game: GameName, part: Part): Place {
  const { locale, home, donations, privacy } = COUNTRIES[language];
  return {
    language, locale, home, donations, privacy,
    address: addressIn(language, game, ''),
    rules: addressIn(language, game, '/regole'),
    lessons: addressIn(language, game, '/strategia'),
    alternates: alternates(game, part),
    tongue: LANGUAGES.filter(other => other !== language && played(other, game)).map(other => ` · <a href="${addressIn(other, game, part)}" hreflang="${other}" lang="${other}">${COUNTRIES[other].name}</a>`).join(''),
  };
}
