import { entry } from '../../game/errors.ts';
import { isBust, pointsOf } from '../../seven/points.ts';
import { mostFor } from '../../seven/stakes.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { chips } from '../betting/chips.ts';
import { renderRaises } from '../betting/raises.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { signed } from '../signed.ts';

function pointsShown({ players, hand }: TableView, seat: number, own: boolean): string {
  const { open, covered } = entry(players, seat, 'player');
  const known = own ? hand ?? [] : covered === 0 ? open : [];
  return known.length === 0 ? '' : `${pointsOf(known)}${isBust(known) ? ', sballato' : ''}`;
}

function wordsFor(table: TableView, seat: number, own: boolean): string {
  const points = pointsShown(table, seat, own);
  if (table.result !== null) return [points, signed(entry(table.result.changes, seat, 'change'))].filter(text => text !== '').join(' · ');
  const { stake, standing } = entry(table.players, seat, 'player');
  return [stake > 0 && standing !== 'bust' ? `punta ${String(stake)}` : '', points === '' ? '' : own ? `hai ${points}` : points].filter(text => text !== '').join(' · ');
}

function spot(view: AnyView, table: TableView, seat: number): HTMLElement {
  const { open, stake, standing } = entry(table.players, seat, 'player');
  const own = seat === view.you;
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  shown.classList.toggle('beaten', table.result !== null && entry(table.result.changes, seat, 'change') < 0);
  if (!own && open.length > 0) {
    const row = make('span', 'shown', '');
    row.append(...open.map(face));
    shown.append(row);
  }
  if (table.result === null && stake > 0 && standing !== 'bust') shown.append(chips(stake));
  const words = wordsFor(table, seat, own);
  if (words !== '') shown.append(make('span', 'word', words));
  return shown;
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { you } = view;
  const { outcome, players, stock } = table;
  renew(element('stock', HTMLElement), [back()]);
  element('left-over', HTMLElement).textContent = stock === 1 ? '1 carta' : `${String(stock)} carte`;
  renew(element('spots', HTMLElement), outcome === null ? players.map((_, seat) => spot(view, table, seat)) : []);
  renew(element('own-won', HTMLElement), you === null ? [] : [chips(entry(players, you, 'player').chips)]);
}

export function renderCovered({ you }: AnyView, { players, hand }: TableView): void {
  if (you !== null && hand?.length === 0) element('hand', HTMLElement).append(...Array.from({ length: entry(players, you, 'player').covered }, back));
}

export function renderChoices({ you }: AnyView, { phase, turn, players, dealer }: TableView): void {
  const asked = you !== null && turn === you && (phase === 'stake' || phase === 'draw' || phase === 'bank');
  show('bets', asked);
  if (!asked) return;
  for (const id of ['more', 'enough']) show(id, phase !== 'stake');
  renderRaises(phase === 'stake' ? mostFor(players, dealer, you) : 0, 'punta');
}
