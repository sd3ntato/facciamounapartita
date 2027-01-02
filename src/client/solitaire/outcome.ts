import { clock } from '../../solitaire/clock.ts';
import { ofDay } from '../boast.ts';
import { renderBoast, hideBoast, wireBoasting } from '../boasting.ts';
import { element, show } from '../dom.ts';
import { listRow, renderRows } from '../rows.ts';

export interface Result {
  readonly title: string;
  readonly moves: number;
  readonly spent: number | null;
  readonly record: number | null;
  readonly day: string | null;
  readonly next: HTMLButtonElement;
}

let next: HTMLButtonElement | null = null;

function mosse(moves: number): string {
  return `${String(moves)} mosse`;
}

export function hideOutcome(): void {
  show('outcome', false);
  hideBoast();
  const placing = element('placing', HTMLElement);
  placing.hidden = false;
  if (placing.closest('#daily') === null) element('challenge', HTMLButtonElement).before(placing);
}

export function fillOutcome({ title, moves, spent, record, day, next: after }: Result, detail: string): void {
  next = after;
  element('next', HTMLButtonElement).textContent = after.textContent;
  element('ended', HTMLParagraphElement).textContent = detail;
  renderRows([
    listRow('mosse', [String(moves)]),
    ...spent === null ? [] : [listRow('tempo', [clock(spent)])],
    ...record === null || record >= moves ? [] : [listRow('il tuo record', [mosse(record)])],
  ], 'single');
  const placing = element('placing', HTMLElement);
  placing.hidden = false;
  if (day !== null) element('acts', HTMLElement).before(placing);
  renderBoast(day === null
    ? { text: `Ho vinto al ${title} in ${mosse(moves)}! Prova a battermi`, line: `ho vinto al ${title}`, big: mosse(moves), dare: 'prova a battermi' }
    : { text: `${title.charAt(0).toUpperCase()}${title.slice(1)} ${ofDay(day)}: ${mosse(moves)}. Con le stesse carte sai fare di meglio?`, line: `${title} ${ofDay(day)}`, big: mosse(moves), dare: 'sai fare di meglio?' });
}

export function wireOutcome(fan: () => readonly HTMLImageElement[]): void {
  wireBoasting({ game: () => null, fan });
  element('next', HTMLButtonElement).addEventListener('click', () => { next?.click(); });
}
