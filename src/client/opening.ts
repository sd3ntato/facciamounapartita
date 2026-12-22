import { wireAbsence } from './absence.ts';
import { wire } from './controls.ts';
import { element } from './dom.ts';
import { wireDrag } from './drag.ts';
import { announceFound } from './found.ts';
import { wireGestures } from './gesture.ts';
import { wireHome } from './home.ts';
import { joinTable } from './joining.ts';
import { tableCode } from './link.ts';
import { savedName } from './memory.ts';
import { replay } from './motion.ts';
import { type Page, usePage } from './page.ts';
import { paint } from './screens.ts';
import { wireCursor } from './sharing.ts';
import { wireAccount } from './signin.ts';
import { wireSound } from './sounds.ts';
import { changed, onChange } from './store.ts';
import { carryVisit, wireVisits } from './visits.ts';

export function openPage(page: Page): void {
  usePage(page);
  wireVisits();
  addEventListener('hashchange', () => {
    carryVisit();
    location.reload();
  });
  addEventListener('resize', changed);
  onChange(paint);
  onChange(replay);
  wire();
  wireGestures();
  wireDrag();
  wireCursor();
  wireAbsence();
  wireSound();
  wireHome();
  element('name', HTMLInputElement).value = savedName() ?? '';
  wireAccount();
  const code = tableCode();
  if (code !== null) joinTable(code);
  announceFound();
  paint();
}
