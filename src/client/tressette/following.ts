import { playable } from '../../tressette/cards.ts';
import { ledIn, mustFollow } from '../../tressette/play.ts';
import type { TableView } from '../../tressette/table.ts';
import { element } from '../dom.ts';
import { rejected } from '../receive.ts';
import { mine, shownTable } from '../store.ts';
import { refused } from '../studying.ts';
import { tableOf } from '../tables.ts';
import { canThrow, throwCard } from '../trick/throwing.ts';

export function ruleFor({ hand, trick }: TableView): string | null {
  return mustFollow(hand ?? [], trick);
}

function barred({ hand, trick }: TableView, id: number): boolean {
  return !playable(hand ?? [], ledIn(trick)).includes(id);
}

export function follow(id: number, from: DOMRect): void {
  const shown = shownTable();
  const table = shown === null ? null : tableOf('tressette', shown);
  const rule = table === null ? null : ruleFor(table);
  if (table === null || rule === null || !canThrow() || !barred(table, id)) {
    throwCard(id, from);
    return;
  }
  rejected({ text: rule, lasting: true });
  refused(rule);
}

export function renderBarred(table: TableView): void {
  const choosing = table.phase === 'play' && mine();
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('barred', choosing && canThrow() && barred(table, Number(shown.dataset.card)));
}
