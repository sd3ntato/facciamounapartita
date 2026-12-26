import { ACCESS_NEEDED, type Me } from '../../social.ts';
import { savedGrant } from '../memory.ts';
import { store } from '../store.ts';
import { read, Rejection } from './asking.ts';
import { meOf } from './shapes.ts';

type Watcher = (me: Me | null) => void;

const watchers: Watcher[] = [];
let known: Me | null = null;
let latest = 0;

function learn(me: Me | null): void {
  if (JSON.stringify(me) === JSON.stringify(known)) return;
  known = me;
  for (const watcher of watchers) watcher(me);
}

export function me(): Me | null {
  return known;
}

export function watchMe(watcher: Watcher): void {
  watchers.push(watcher);
}

function atPlay(): boolean {
  const { view } = store;
  return view !== null && view.you !== null && view.table !== null && view.table.phase !== 'over';
}

export async function refreshMe(): Promise<void> {
  latest += 1;
  const asked = latest;
  if (savedGrant() === null) {
    learn(null);
    return;
  }
  try {
    const found = await read('me', atPlay() ? { playing: 'yes' } : {}, meOf);
    if (asked === latest) learn(found);
  } catch (error) {
    if (!(error instanceof Rejection) || error.status !== ACCESS_NEEDED) throw error;
    known = null;
    for (const watcher of watchers) watcher(null);
  }
}
