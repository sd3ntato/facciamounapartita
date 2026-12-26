import type { Me } from '../../social.ts';
import { element, show } from '../dom.ts';
import { savedGrant } from '../memory.ts';
import { wireAccount } from '../signin.ts';
import { titleOf } from '../tallied.ts';
import { wireVisits } from '../visits.ts';
import { reason } from './asking.ts';
import { me, watchMe } from './me.ts';
import { say } from './parts.ts';
import { startPulse } from './pulse.ts';

type Paint = (known: Me | null) => Promise<void> | void;

function paintWith(paint: Paint): void {
  const known = me();
  show('stranger', savedGrant() === null);
  show('nameless', known?.profile === null);
  for (const part of document.querySelectorAll<HTMLElement>('[data-member]')) part.hidden = (known?.profile ?? null) === null;
  Promise.resolve().then(() => paint(known)).catch((error: unknown) => { say(reason(error)); });
}

export function openSocial(paint: Paint): void {
  wireVisits();
  element('said', HTMLParagraphElement).textContent = '';
  watchMe(() => { paintWith(paint); });
  startPulse();
  wireAccount(grant => Promise.resolve(titleOf(grant)));
  paintWith(paint);
}
