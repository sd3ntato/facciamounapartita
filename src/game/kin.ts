import type { GameName } from './rules.ts';

export const TITLES: Readonly<Record<GameName, string>> = { scala40: 'Scala 40', burraco: 'Burraco', briscola: 'Briscola', scopa: 'Scopa', tressette: 'Tressette' };

export const GAMES = Object.keys(TITLES) as readonly GameName[];

const FAMILIES: readonly (readonly GameName[])[] = [['scala40', 'burraco'], ['briscola', 'scopa', 'tressette']];

export function kinOf(game: GameName): GameName[] {
  return FAMILIES.filter(family => family.includes(game)).flatMap(family => family.filter(other => other !== game));
}

export function othersThan(game: GameName): GameName[] {
  const kin = kinOf(game);
  return [...kin, ...GAMES.filter(other => other !== game && !kin.includes(other))];
}

export function isGame(name: string): name is GameName {
  return Object.hasOwn(TITLES, name);
}
