import { UNFIT } from '../../game/laid.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import type { Page } from '../page.ts';
import { rejectLaid } from './adopting.ts';
import type { Maker } from './fitting.ts';
import { wireSlide } from './slide.ts';
import { spotting, type Welcome } from './spots.ts';
import { type Drop, dropWith, takeBack } from './staging.ts';

export function wireStock(): void {
  element('stock', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) send({ type: 'draw' }); });
  wireSlide();
}

export function wireLaid(reach: () => void): void {
  wireStock();
  element('pile', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) reach(); });
}

export function laidInput(welcome: Welcome, act: (id: number, target: Drop) => void, make: Maker): Pick<Page, 'spotAt' | 'drop' | 'tap' | 'rejected'> {
  const drop = dropWith(act);
  const rejected = (reason: string): void => {
    rejectLaid();
    if (reason === UNFIT) takeBack(make);
  };
  return { spotAt: spotting(welcome), drop, tap: id => { drop(id, { kind: 'hand' }); }, rejected };
}
