import type { AnyTable } from '../../views.ts';
import { element } from '../dom.ts';
import { rejected } from '../receive.ts';
import { mine, shownTable } from '../store.ts';
import { refused } from '../studying.ts';
import { canThrow } from './throwing.ts';

type Rule = (table: AnyTable, id: number) => string | null;
type Throwing = (id: number, from: DOMRect) => void;

export function following(rule: Rule, laid: Throwing): Throwing {
  return (id, from) => {
    const table = shownTable();
    const broken = table === null || !canThrow() ? null : rule(table, id);
    if (broken === null) {
      laid(id, from);
      return;
    }
    rejected({ text: broken, lasting: true });
    refused(broken);
  };
}

export function renderBarred(rule: Rule, table: AnyTable): void {
  const choosing = mine() && canThrow();
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('barred', choosing && rule(table, Number(shown.dataset.card)) !== null);
}
