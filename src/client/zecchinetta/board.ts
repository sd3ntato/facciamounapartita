import type { LaneView, TableView } from '../../zecchinetta/table.ts';
import { mostFor } from '../../zecchinetta/play.ts';
import type { AnyView } from '../../views.ts';
import { chips } from '../betting/chips.ts';
import { renderRaises } from '../betting/raises.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';
import { changed } from '../store.ts';

let aimed: number | null = null;

export function aimIn({ lanes }: TableView): number | null {
  const open = lanes.filter(({ fate }) => fate === 'open');
  const chosen = open.find(({ card }) => card === aimed) ?? open[open.length - 1];
  return chosen?.card ?? null;
}

function total({ bets }: LaneView): number {
  return bets.reduce((sum, bet) => sum + bet, 0);
}

function caption(lane: LaneView, you: number | null): string {
  if (total(lane) === 0) return '';
  if (lane.fate === 'lost') return 'al banco';
  if (lane.fate === 'paid') return 'pagata';
  const own = you === null ? 0 : lane.bets[you] ?? 0;
  return own === 0 ? '' : `${String(own)} ${own === 1 ? 'tua' : 'tue'}`;
}

function laneOf(lane: LaneView, you: number | null, aiming: number | null): HTMLElement {
  const shown = make('button', `lane ${lane.fate}`, '');
  shown.type = 'button';
  shown.dataset.key = String(lane.card);
  shown.disabled = aiming === null || lane.fate !== 'open';
  shown.classList.toggle('aimed', aiming === lane.card);
  const lying = make('span', 'lying', '');
  if (lane.fate === 'open' && total(lane) > 0) lying.append(chips(total(lane)));
  shown.append(face(lane.card), lying, make('span', 'own', caption(lane, you)));
  return shown;
}

export function wireLanes(): void {
  element('lanes', HTMLElement).addEventListener('click', ({ target }) => {
    const lane = target instanceof Element ? target.closest<HTMLButtonElement>('.lane') : null;
    if (lane === null || lane.disabled) return;
    aimed = Number(lane.dataset.key);
    changed();
  });
}

function labelled(cards: readonly HTMLElement[], text: string): HTMLElement[] {
  return cards.length === 0 ? [] : [...cards, make('span', 'label', text)];
}

export function renderBoard({ you }: AnyView, table: TableView): void {
  const { phase, turn, lanes, bank, gone, stock, outcome, dealer } = table;
  const asked = you !== null && phase === 'stake' && turn === you;
  const lying = outcome === null;
  const [last] = gone.slice(-1);
  renew(element('stock', HTMLElement), lying ? labelled([back()], `mazzo ${String(stock)}`) : []);
  renew(element('turned', HTMLElement), lying && last !== undefined ? labelled([face(last)], 'ultima') : []);
  renew(element('bank', HTMLElement), lying && bank !== null ? labelled([face(bank)], dealer === you ? 'il tuo banco' : 'banco') : []);
  renew(element('lanes', HTMLElement), lying ? lanes.map(lane => laneOf(lane, you, asked ? aimIn(table) : null)) : []);
  show('bets', asked);
  if (asked) renderRaises(mostFor(table, you), 'punta');
}
