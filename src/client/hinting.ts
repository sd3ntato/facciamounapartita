import type { Advice } from '../game/advice.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { withBots } from './alone.ts';
import { element, show } from './dom.ts';
import { laying } from './laying/laying.ts';
import { page } from './page.ts';
import { changed, store } from './store.ts';

interface Known {
  readonly table: AnyTable;
  readonly staged: string;
  readonly advice: Advice;
}

let asked = false;
let known: Known | null = null;

function advisable(view: AnyView | null): boolean {
  return withBots(view) && page().look(view.table).turn === view.you;
}

function adviceFor(table: AnyTable, seat: number): Advice {
  const staged = laying.staged.map(({ cards }) => cards.join()).join(';');
  if (known?.table !== table || known.staged !== staged) known = { table, staged, advice: page().advise(table, seat, id => page().picture(id).alt) };
  return known.advice;
}

export function hint(): Advice | null {
  const { view } = store;
  if (!withBots(view) || !advisable(view)) {
    asked = false;
    known = null;
  }
  return asked && withBots(view) ? adviceFor(view.table, view.you) : null;
}

export function renderHint(): void {
  const advice = hint();
  show('hint', withBots(store.view));
  const button = element('hint', HTMLButtonElement);
  button.disabled = !advisable(store.view);
  button.ariaPressed = String(advice !== null);
  const game = element('game', HTMLElement);
  for (const spot of ['stock', 'pile'] as const) game.classList.toggle(`to-${spot}`, advice?.spot === spot);
  for (const shown of game.querySelectorAll<HTMLElement>('.card[data-card]')) shown.classList.toggle('advised', advice?.cards.includes(Number(shown.dataset.card)) === true);
}

export function wireHint(): void {
  element('hint', HTMLButtonElement).addEventListener('click', () => {
    asked = !asked || store.notice !== null;
    store.notice = null;
    changed();
  });
}
