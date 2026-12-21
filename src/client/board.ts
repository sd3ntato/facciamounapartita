import { isJoker } from '../game/cards.ts';
import { makeMeld } from '../game/combine.ts';
import { type Meld, meldPoints, represented, SHORTEST_MELD } from '../game/meld.ts';
import type { Draft, Place } from '../game/state.ts';
import type { TableView } from '../views.ts';
import { placePiles } from './area.ts';
import { send } from './channel.ts';
import { element, make } from './dom.ts';
import { back, face } from './face.ts';
import { ownCard } from './hand.ts';
import { restage } from './intents.ts';
import { arrange, groupKey, type Item, meldKey, placeOf } from './layout.ts';
import { slidable } from './slide.ts';
import { marked } from './spots.ts';
import { store } from './store.ts';

function laid(meld: Meld, index: number, place: Place, seated: boolean): HTMLElement {
  const box = marked(make('div', 'meld', ''), 'meld', index);
  box.append(...meld.cards.map((id, at) => {
    const shown = face(id, represented(meld, at));
    return isJoker(id) ? marked(shown, 'joker', index) : shown;
  }));
  return seated ? slidable(box, meldKey(index), place, (at, live) => { send({ type: 'place', meld: index, at, live }); }) : box;
}

function caption(ids: readonly number[], meld: Meld | null): string {
  if (meld !== null) return `${String(meldPoints(meld))} punti`;
  return ids.length < SHORTEST_MELD ? '' : 'non valida';
}

function pending(group: Draft, index: number, own: boolean, taken: number | null): HTMLElement {
  const box = own ? marked(make('div', 'group', ''), 'group', index) : make('div', 'group', '');
  const meld = makeMeld(group.cards);
  const shown = (id: number, stands: number | null): HTMLElement => own ? ownCard(id, stands, taken) : face(id, stands);
  const row = make('div', 'row', '');
  row.append(...(meld === null ? group.cards.map(id => shown(id, null)) : meld.cards.map((id, at) => shown(id, represented(meld, at)))));
  box.append(row, make('span', '', caption(group.cards, meld)));
  return own ? slidable(box, groupKey(group.key), group.at, (at, live) => { restage(group.key, at, live); }) : box;
}

export function renderBoard(table: TableView, mine: boolean, seated: boolean): void {
  const drafts = mine ? store.staged : table.draft;
  const drawing = mine && table.phase === 'draw';
  const stock = element('stock', HTMLButtonElement);
  stock.replaceChildren(back(), make('span', '', `tallone ${String(table.stock)}`));
  stock.disabled = !drawing;
  const pile = element('pile', HTMLButtonElement);
  pile.replaceChildren(table.discard === null ? make('span', 'slot', '') : face(table.discard, null), make('span', '', 'pozzo'));
  pile.disabled = !drawing;
  placePiles();
  arrange([
    ...table.melds.map((meld, index): Item => {
      const at = placeOf(table, index);
      return { key: meldKey(index), element: laid(meld, index, at, seated), at };
    }),
    ...drafts.map((group, index): Item => ({ key: groupKey(group.key), element: pending(group, index, mine, table.taken), at: group.at })),
  ]);
}
