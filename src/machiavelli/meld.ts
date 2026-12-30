import { ACE, HIGH_ACE } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { runsOn } from '../scala40/runs.ts';
import { makeSet } from '../scala40/sets.ts';

const { makeRun } = runsOn({ low: ACE, longest: HIGH_ACE });

export function makeMeld(ids: readonly number[]): Meld | null {
  return makeSet(ids) ?? makeRun(ids);
}
