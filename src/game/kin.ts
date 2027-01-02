import type { GameName } from './rules.ts';

export const TITLES: Readonly<Record<GameName, string>> = { scala40: 'Scala 40', briscola: 'Briscola', scopa: 'Scopa', burraco: 'Burraco', tressette: 'Tressette', 'asso-piglia-tutto': 'Asso piglia tutto', 'tressette-a-perdere': 'Tressette a perdere', 'scopone-scientifico': 'Scopone scientifico', ramino: 'Ramino', stoppa: 'Stoppa', 'briscola-in-5': 'Briscola in 5', cirulla: 'Cirulla', rubamazzo: 'Rubamazzo', 'la-fiera': 'La fiera', machiavelli: 'Machiavelli', pinnacola: 'Pinnacola', canasta: 'Canasta', marafone: 'Marafone', bestia: 'Bestia', 'sette-e-mezzo': 'Sette e mezzo', cucu: 'Cucù', dubito: 'Dubito', pinella: 'Pinella', 'ramino-pokerato': 'Ramino pokerato', 'scopa-a-15': 'Scopa a 15', asino: 'Asino', 'uomo-nero': 'Uomo nero', 'peppa-tencia': 'Peppa tencia', trentuno: 'Trentuno', zecchinetta: 'Zecchinetta', telesina: 'Telesina', terziglio: 'Terziglio', 'terziglio-bolognese': 'Terziglio bolognese', belote: 'Belote', tarocchino: 'Tarocchino bolognese' };

export const GAMES = Object.keys(TITLES) as readonly GameName[];

const LOWEST: readonly GameName[] = ['scala40', 'tressette-a-perdere', 'ramino', 'machiavelli', 'dubito', 'asino', 'uomo-nero', 'peppa-tencia'];
const FAMILIES: readonly (readonly GameName[])[] = [['scala40', 'burraco', 'ramino', 'machiavelli', 'pinnacola', 'canasta', 'dubito', 'pinella', 'ramino-pokerato', 'uomo-nero', 'peppa-tencia', 'telesina', 'belote'], ['briscola', 'scopa', 'tressette', 'asso-piglia-tutto', 'tressette-a-perdere', 'scopone-scientifico', 'stoppa', 'briscola-in-5', 'cirulla', 'rubamazzo', 'marafone', 'bestia', 'sette-e-mezzo', 'cucu', 'scopa-a-15', 'asino', 'trentuno', 'zecchinetta', 'terziglio'], ['la-fiera'], ['tarocchino', 'terziglio-bolognese']];
const TWINS: readonly (readonly GameName[])[] = [['scala40', 'ramino', 'machiavelli', 'ramino-pokerato'], ['burraco', 'pinnacola', 'canasta', 'pinella'], ['scopa', 'scopone-scientifico', 'asso-piglia-tutto', 'cirulla', 'rubamazzo', 'scopa-a-15'], ['tarocchino', 'terziglio-bolognese'], ['tressette', 'marafone', 'tressette-a-perdere', 'terziglio', 'tarocchino', 'terziglio-bolognese', 'belote', 'peppa-tencia'], ['briscola', 'briscola-in-5'], ['stoppa', 'bestia', 'sette-e-mezzo', 'cucu', 'trentuno', 'zecchinetta', 'telesina'], ['asino', 'uomo-nero', 'dubito']];

const LONG: readonly GameName[] = ['scala40', 'burraco', 'ramino', 'machiavelli', 'pinnacola', 'canasta', 'pinella', 'ramino-pokerato', 'belote', 'tarocchino', 'terziglio-bolognese'];
const SHORT_SINCE = '2026-12-30';

export function oneHandDaily(game: GameName, day: string): boolean {
  return LONG.includes(game) && day >= SHORT_SINCE;
}

export function lowestWins(game: GameName): boolean {
  return LOWEST.includes(game);
}

const ARTICLE = /^la /iu;

export function atGame(title: string): string {
  if (ARTICLE.test(title)) return title.replace(ARTICLE, 'alla ');
  return `${/^a/iu.test(title) ? 'ad' : 'a'} ${title}`;
}

export function ofGame(title: string): string {
  return ARTICLE.test(title) ? title.replace(ARTICLE, 'della ') : `di ${title}`;
}

function besideIn(groups: readonly (readonly GameName[])[], game: GameName): GameName[] {
  return groups.filter(group => group.includes(game)).flatMap(group => group.filter(other => other !== game));
}

export function kinOf(game: GameName): GameName[] {
  return besideIn(FAMILIES, game);
}

export function othersThan(game: GameName): GameName[] {
  return [...new Set([...besideIn(TWINS, game), ...kinOf(game), ...GAMES.filter(other => other !== game)])];
}

export function isGame(name: string): name is GameName {
  return Object.hasOwn(TITLES, name);
}

const BLUFFED: readonly GameName[] = ['stoppa', 'dubito', 'bestia', 'ramino-pokerato', 'la-fiera', 'telesina'];

export function bluffed(game: GameName): boolean {
  return BLUFFED.includes(game);
}

const LUCKY = ['asino', 'uomo-nero', 'zecchinetta'] as const satisfies readonly GameName[];

export type Studied = Exclude<GameName, (typeof LUCKY)[number]>;

export function studied(game: GameName): game is Studied {
  return !LUCKY.some(lucky => lucky === game);
}
