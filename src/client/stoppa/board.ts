import { entry } from '../../game/errors.ts';
import { pointOf } from '../../stoppa/point.ts';
import { DEALS, isBig, potOf } from '../../stoppa/stakes.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { amountOf, chips } from '../betting/chips.ts';
import { started } from './starting.ts';

function betting({ phase }: TableView): boolean {
  return phase === 'bet' || phase === 'shown';
}

export function countedNow(table: TableView): readonly number[] {
  const { hand, fresh, contest } = table;
  if (hand === null || !betting(table)) return [];
  return isBig(contest) ? pointOf(hand) : fresh;
}

function pot(contest: number, table: TableView): HTMLElement {
  const shown = make('span', 'pot', '');
  shown.classList.toggle('now', contest === table.contest);
  shown.append(chips(potOf(contest, table.players.length)));
  return shown;
}

function potName(contest: number): string {
  return isBig(contest) ? 'piatto grosso' : `piatto piccolo ${String(contest + 1)} di ${String(DEALS.length)}`;
}

function renderPots(table: TableView): void {
  const { contest, players } = table;
  const left = betting(table) ? Array.from({ length: DEALS.length + 1 - contest }, (_, step) => contest + step) : [];
  renew(element('pots', HTMLElement), left.map(one => pot(one, table)));
  element('pot-name', HTMLElement).textContent = left.length === 0 ? '' : `${potName(contest)}, ${amountOf(potOf(contest, players.length))}`;
}

function spot(view: AnyView, table: TableView, seat: number): HTMLElement {
  const { bet, standing } = entry(table.players, seat, 'player');
  const cards = table.award?.shown[seat] ?? [];
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  shown.classList.toggle('beaten', table.award !== null && table.award.seat !== seat);
  if (cards.length > 0) {
    const row = make('span', 'shown', '');
    row.append(...cards.map(face));
    shown.append(row);
  }
  if (bet > 0) shown.append(chips(bet));
  const word = standing === 'out' ? (bet > 0 ? 'lascia' : 'passa') : bet > 0 ? String(bet) : '';
  if (word !== '') shown.append(make('span', 'word', word));
  return shown;
}

function renderRun(table: TableView): void {
  const own = started();
  const cards = own === null ? table.run.map(({ card }) => card) : [own];
  const place = element('run', HTMLElement);
  place.style.setProperty('--count', String(cards.length));
  renew(place, cards.map(face));
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { you } = view;
  renew(element('stock', HTMLElement), [back()]);
  renderPots(table);
  renew(element('spots', HTMLElement), betting(table) ? table.players.map((_, seat) => spot(view, table, seat)) : []);
  renderRun(table);
  renew(element('own-won', HTMLElement), you === null ? [] : [chips(entry(table.players, you, 'player').chips)]);
}

export function renderCounted(table: TableView): void {
  const counted = countedNow(table);
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('aside', counted.length > 0 && !counted.includes(Number(shown.dataset.card)));
}
