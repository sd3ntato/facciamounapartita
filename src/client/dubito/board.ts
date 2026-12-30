import type { TableView } from '../../dubito/table.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { claimed } from './names.ts';
import { pickedCards } from './picking.ts';

const ROW = 16;

function countOf(cards: number): string {
  if (cards === 0) return '';
  return cards === 1 ? '1 carta' : `${String(cards)} carte`;
}

function saying(view: AnyView, { claim }: TableView): string {
  if (claim === null) return '';
  return `${claim.seat === view.you ? 'hai detto' : `${seatName(view, claim.seat)} dice`}: ${claimed(claim.rank, claim.count)}`;
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { claim, stock, outcome, hand } = table;
  const pile = make('span', stock === 0 ? 'back none' : 'back', '');
  renew(element('stock', HTMLElement), [pile]);
  element('left-over', HTMLElement).textContent = countOf(stock);
  renew(element('claimed', HTMLElement), claim === null || outcome !== null ? [] : claim.cards?.map(face) ?? Array.from({ length: claim.count }, back));
  element('said', HTMLElement).textContent = outcome === null ? saying(view, table) : '';
  const held = element('hand', HTMLElement);
  const count = hand?.length ?? 0;
  held.classList.toggle('many', count > ROW);
  held.style.setProperty('--row', String(Math.ceil(count / 2)));
}

export function renderChoices({ you }: AnyView, { phase, turn, claim, rank }: TableView): void {
  const own = you !== null && phase === 'play' && turn === you;
  const doubtful = you !== null && phase === 'play' && claim !== null && claim.seat !== you;
  show('bets', own || doubtful);
  show('doubt', doubtful);
  show('lay', own);
  const count = pickedCards().length;
  const lay = element('lay', HTMLButtonElement);
  lay.disabled = count === 0;
  lay.textContent = count === 0 ? 'cala' : `cala ${claimed(rank, count)}`;
}
