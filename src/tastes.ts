import { record, text } from './fields.ts';

export const TASTES = ['italian', 'french', 'whole', 'theme', 'language'] as const;
export type Taste = (typeof TASTES)[number];
export type Tastes = Readonly<Partial<Record<Taste, string>>>;

const CHOICE = /^[a-z-]{0,40}$/u;

export function tastesIn(value: unknown): Tastes {
  const given = record(value);
  return Object.fromEntries(TASTES.filter(taste => given[taste] !== undefined).map(taste => [taste, text(given[taste], CHOICE)]));
}
