import { send } from '../channel.ts';
import { element } from '../dom.ts';
import type { Page } from '../page.ts';
import { rejectLaid } from './adopting.ts';
import { wireSlide } from './slide.ts';
import { spotting, type Welcome } from './spots.ts';
import { type Drop, dropWith } from './staging.ts';

export function wireLaid(reach: () => void): void {
  element('stock', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) send({ type: 'draw' }); });
  element('pile', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) reach(); });
  wireSlide();
}

export function laidInput(welcome: Welcome, act: (id: number, target: Drop) => void): Pick<Page, 'spotAt' | 'drop' | 'tap' | 'rejected'> {
  const drop = dropWith(act);
  return { spotAt: spotting(welcome), drop, tap: id => { drop(id, { kind: 'hand' }); }, rejected: rejectLaid };
}
