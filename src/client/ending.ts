import { entry } from '../game/errors.ts';
import { bondOf, sidesOf } from '../game/pairing.ts';
import type { AnyView } from '../views.ts';
import { boastOf, challengeBoast, type Final } from './boast.ts';
import { hideBoast, renderBoast } from './boasting.ts';
import { element, make, show } from './dom.ts';
import { forgetElsewhere, renderElsewhere } from './elsewhere.ts';
import { page } from './page.ts';
import { forgetPrize, renderPrize } from './prize.ts';
import { renderRanking } from './ranking.ts';
import { renderCup, renderNext, renderReplay } from './replay.ts';
import { foldSteps } from './saving.ts';
import { namesOf } from './sides.ts';
import { store } from './store.ts';

export type Layout = 'facing' | 'columns' | 'listed';

export interface Headline {
  readonly title: string;
  readonly detail: string;
}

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

export function ownFirst<T>(all: readonly T[], own: (one: T) => boolean): readonly T[] {
  const start = Math.max(all.findIndex(own), 0);
  return [...all.slice(start), ...all.slice(0, start)];
}

export function renderRows(rows: readonly HTMLTableRowElement[], layout: Layout): void {
  const counts = element('counts', HTMLTableElement);
  counts.className = layout;
  counts.replaceChildren(...rows);
}

export function renderCounts(view: AnyView, lines: (firsts: readonly number[]) => HTMLTableRowElement[]): void {
  const sides = ownFirst(sidesOf(view.seats.length, bondOf(page().game)), seats => seats.some(seat => seat === view.you));
  renderRows([row('', sides.map(seats => namesOf(view, seats))), ...lines(sides.map(seats => entry(seats, 0, 'side')))], sides.length === 2 ? 'facing' : 'columns');
}

export function showOutcome(shown: boolean): void {
  show('outcome', shown);
  if (shown) return;
  hideBoast();
  forgetElsewhere();
  forgetPrize();
  foldSteps();
}

export function renderEnding(view: AnyView, { title, detail }: Headline, final: Final | null, ready: readonly number[]): void {
  element('winner', HTMLParagraphElement).textContent = title;
  element('ended', HTMLParagraphElement).textContent = detail;
  const challenge = final !== null && view.daily !== null;
  if (final === null) renderNext('prossima mano');
  else if (challenge) renderNext('altra partita');
  else renderReplay(view, ready);
  renderCup(view, final !== null && final.winners.length > 0);
  renderRanking(challenge ? store.ranking : null, view.you !== null);
  show('counts', !challenge || store.ranking === null);
  show('acts', view.you !== null);
  renderElsewhere(view, final !== null);
  renderPrize(final !== null && view.you !== null);
  show('support', final !== null);
  show('boast', final !== null && (!challenge || store.ranking !== null));
  if (final === null || view.you === null || (challenge && store.ranking === null)) hideBoast();
  else if (challenge && store.ranking !== null) renderBoast(challengeBoast(page().game, store.ranking));
  else renderBoast(boastOf(page().game, view.you, sidesOf(view.seats.length, bondOf(page().game)).length < view.seats.length, final));
}
