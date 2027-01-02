import { element, show } from './dom.ts';
import { throwInput } from './dropping.ts';
import type { Page } from './page.ts';
import { pickAlso, pickedCards, toggle } from './picking.ts';
import { rejected } from './receive.ts';
import { changed } from './store.ts';
import { canThrow } from './trick/throwing.ts';

export interface Handing {
  readonly count: number;
  readonly ready: string;
  readonly barred: (id: number) => string | null;
  readonly give: (cards: readonly number[]) => void;
}

function missing(left: number): string {
  return left === 1 ? 'manca una carta' : `scegli ${String(left)} carte`;
}

export function wireHanding(asked: () => Handing | null): void {
  element('give', HTMLButtonElement).addEventListener('click', () => {
    const handing = asked();
    const cards = pickedCards();
    if (handing?.count === cards.length) handing.give(cards);
  });
}

function choosing({ count, barred }: Handing, id: number, pick: (id: number, most: number) => void): void {
  const broken = barred(id);
  if (broken === null) pick(id, count);
  else rejected({ text: broken, lasting: true });
}

export function handingInput(asked: () => Handing | null, throwIt: (id: number, from: DOMRect) => void): Pick<Page, 'spotAt' | 'drop' | 'tap' | 'kept'> {
  const input = throwInput(() => canThrow() || asked() !== null, (id, from) => {
    const handing = asked();
    if (handing === null) {
      throwIt(id, from);
      return;
    }
    choosing(handing, id, pickAlso);
    changed();
  });
  return {
    ...input,
    tap: (id, from) => {
      const handing = asked();
      if (handing === null) input.tap(id, from);
      else choosing(handing, id, toggle);
    },
  };
}

export function renderHanding(handing: Handing | null): void {
  show('bets', handing !== null);
  if (handing === null) return;
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('barred', handing.barred(Number(shown.dataset.card)) !== null);
  const left = handing.count - pickedCards().length;
  const give = element('give', HTMLButtonElement);
  give.disabled = left > 0;
  give.textContent = left === 0 ? handing.ready : missing(left);
}
