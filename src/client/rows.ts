import { element, make } from './dom.ts';

export type Layout = 'facing' | 'columns' | 'listed' | 'single';

function headed(label: string): HTMLTableCellElement {
  const head = make('th', '', label);
  head.scope = 'row';
  return head;
}

function lined(cells: readonly HTMLTableCellElement[]): HTMLTableRowElement {
  const line = make('tr', '', '');
  line.append(...cells);
  return line;
}

export function listRow(label: string, cells: readonly string[]): HTMLTableRowElement {
  return lined([headed(label), ...cells.map(cell => make('td', '', cell))]);
}

export function row(label: string, cells: readonly string[]): HTMLTableRowElement {
  const [left, right] = cells;
  if (left === undefined || right === undefined || cells.length > 2) return listRow(label, cells);
  return lined([make('td', '', left), headed(label), make('td', '', right)]);
}

export function renderRows(rows: readonly HTMLTableRowElement[], layout: Layout): void {
  const counts = element('counts', HTMLTableElement);
  counts.className = layout;
  counts.replaceChildren(...rows);
}
