import { heads } from '../../game/random.ts';
import type { AnyView } from '../../views.ts';
import type { Primer } from '../../visiting.ts';
import { primed, savedGrant, savePrimed, seatsTaken } from '../memory.ts';
import { still } from '../motion.ts';
import { waiting } from '../pacing.ts';
import { page } from '../page.ts';
import { store } from '../store.ts';
import { send } from '../visits.ts';
import { castOf, loaded, perform } from './scene.ts';

function note(what: Primer, value: number): void {
  send('primer', what, value);
}

function untouched({ table, you }: AnyView): boolean {
  const now = store.view?.table ?? null;
  return table !== null && now !== null && you !== null && store.lifted === null && page().look(now).places[you]?.cards === page().look(table).places[you]?.cards;
}

export function teach(view: AnyView): void {
  const { lesson } = page();
  if (view.you === null || primed()) return;
  savePrimed();
  if (lesson === null || seatsTaken() > 1 || savedGrant() !== null || still()) return;
  if (!heads()) {
    note('hidden', 0);
    return;
  }
  note('shown', 0);
  const cast = castOf(lesson);
  setTimeout(() => {
    if (untouched(view) && loaded(cast)) perform(cast, seconds => { note('skipped', seconds); });
    else note('late', 0);
  }, waiting());
}
