import type { GameName } from '../../src/game/rules.ts';
import type { GamePage } from '../pages.ts';
import type { Foreign } from '../places.ts';
import type { Strategy } from '../strategies.ts';
import type { Dictionary, Words } from './translating.ts';

export interface Told extends Pick<GamePage, 'heading' | 'description' | 'art' | 'tagline' | 'guide'> {
  readonly strategy: Strategy;
  readonly note: string;
}

export interface Tongue {
  readonly language: Foreign;
  readonly games: Partial<Readonly<Record<GameName, Told>>>;
  readonly page: Words;
  readonly code: Dictionary;
  readonly wording: URL;
  readonly partners: string;
  readonly strategyOf: (title: string) => string;
  readonly practise: (count: number) => string;
}
