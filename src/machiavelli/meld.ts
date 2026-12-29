import { HIGH_ACE } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { runsUpTo } from '../scala40/runs.ts';
import { makeSet } from '../scala40/sets.ts';

const { makeRun } = runsUpTo(HIGH_ACE);

export function makeMeld(ids: readonly number[]): Meld | null {
  return makeSet(ids) ?? makeRun(ids);
}
