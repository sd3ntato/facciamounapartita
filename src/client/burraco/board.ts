import { entry } from '../../game/errors.ts';
import { burracoOf, makeMeld, type Meld, represented, wildOf } from '../../burraco/meld.ts';
import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { standing } from '../french.ts';
import { rearrange } from '../rearranging.ts';
import { renew } from '../renewing.ts';
import { held, laying, playable, welcoming } from './laying.ts';

const SCALES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42] as const;
const NAMES = { clean: 'pulito', dirty: 'sporco' } as const;

function laid(meld: Meld): HTMLElement {
  const box = make('div', 'meld', '');
  const wild = wildOf(meld);
  const burraco = burracoOf(meld);
  box.append(...meld.cards.map((id, at) => standing(id, id === wild ? represented(meld, at) : null)));
  box.classList.toggle('burraco', burraco !== null);
  if (burraco !== null) box.append(make('small', burraco, NAMES[burraco]));
  return box;
}

function own(meld: Meld, index: number): HTMLElement {
  const box = laid(meld);
  box.dataset.drop = 'meld';
  box.dataset.index = String(index);
  box.classList.toggle('open', welcoming(meld, held()));
  return box;
}

function overflowing(zone: HTMLElement): boolean {
  const boxes = [...zone.children].map(child => child.getBoundingClientRect());
  if (boxes.length === 0) return false;
  const { width, height } = zone.getBoundingClientRect();
  return Math.max(...boxes.map(({ bottom }) => bottom)) - Math.min(...boxes.map(({ top }) => top)) > height || boxes.some(box => box.width > width);
}

function fit(zone: HTMLElement): void {
  for (const scale of SCALES) {
    zone.style.setProperty('--scale', String(scale));
    if (!overflowing(zone)) return;
  }
}

function renderMiddle(table: TableView): void {
  const drawing = playable('draw');
  const stock = element('stock', HTMLButtonElement);
  renew(stock, [back(), make('span', '', `mazzo ${String(table.stock)}`)]);
  stock.disabled = !drawing;
  const pile = element('pile', HTMLButtonElement);
  pile.disabled = !drawing && !(playable('play') && laying.chosen.length === 1);
  const fanned = element('discarded', HTMLElement);
  fanned.style.setProperty('--count', String(table.pile.length));
  rearrange(fanned, table.pile.map(face));
  element('discards', HTMLElement).textContent = `scarti ${String(table.pile.length)}`;
  renew(element('pots', HTMLElement), [...Array.from({ length: table.pots }, back), make('span', '', table.pots === 1 ? 'pozzetto' : 'pozzetti')]);
  show('pots', table.pots > 0);
}

export function renderBoard({ you }: AnyView, table: TableView): void {
  const side = sideOf(you ?? 0);
  const ours = element('ours', HTMLElement);
  const theirs = element('theirs', HTMLElement);
  renderMiddle(table);
  renew(ours, entry(table.sides, side, 'side').melds.map(you === null ? laid : own));
  renew(theirs, table.sides.flatMap(({ melds }, index) => (index === side ? [] : melds.map(laid))));
  ours.classList.toggle('open', playable('play') && makeMeld(held()) !== null);
  fit(ours);
  fit(theirs);
}
