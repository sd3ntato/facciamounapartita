import { represented } from '../game/meld.ts';
import type { TableView } from '../protocol.ts';
import { element, make } from './dom.ts';
import { back, face } from './face.ts';
import { touch } from './intents.ts';

export function renderBoard(table: TableView, mine: boolean): void {
  element('melds', HTMLElement).replaceChildren(...table.melds.map((laid, index) => {
    const box = make('button', 'meld', '');
    box.type = 'button';
    box.disabled = !mine || table.phase !== 'play';
    box.append(...laid.cards.map((id, at) => face('span', id, represented(laid, at))));
    box.addEventListener('click', () => { touch(laid, index); });
    return box;
  }));
  const drawing = mine && table.phase === 'draw';
  const stock = element('stock', HTMLButtonElement);
  stock.replaceChildren(back(), make('span', '', `tallone ${String(table.stock)}`));
  stock.disabled = !drawing;
  const pile = element('pile', HTMLButtonElement);
  pile.replaceChildren(table.discard === null ? make('span', 'slot', '') : face('span', table.discard, null), make('span', '', 'pozzo'));
  pile.disabled = !drawing;
}
