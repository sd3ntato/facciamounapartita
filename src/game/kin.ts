import type { GameName } from './rules.ts';

export const TITLES: Readonly<Record<GameName, string>> = { scala40: 'Scala 40', burraco: 'Burraco', briscola: 'Briscola', scopa: 'Scopa' };

export const KIN: Readonly<Record<GameName, GameName>> = { scala40: 'burraco', burraco: 'scala40', briscola: 'scopa', scopa: 'briscola' };
