import { isJoker } from '../../scala40/cards.ts';
import { makeMeld } from '../../scala40/combine.ts';
import { type Meld, meldPoints, represented, SHORTEST_MELD } from '../../scala40/meld.ts';
import type { Draft } from '../../scala40/state.ts';
import type { Place } from '../../geometry.ts';
import type { TableView } from '../../scala40/table.ts';
import { send } from '../channel.ts';
import { make } from '../dom.ts';
import { own as handled } from '../hand.ts';
import { standing } from './face.ts';
import { restage } from './intents.ts';
import { arrange, groupKey, type Item, meldKey, placeOf } from './layout.ts';
import { renderPiles } from './piles.ts';
import { slidable } from './slide.ts';
import { marked } from './spots.ts';
import { laying } from './laying.ts';

function laid(meld: Meld, index: number, place: Place, seated: boolean): HTMLElement {
  const box = marked(make('div', 'meld', ''), 'meld', index);
  box.append(...meld.cards.map((id, at) => {
    const shown = standing(id, represented(meld, at));
    return isJoker(id) ? marked(shown, 'joker', index) : shown;
  }));
  return seated ? slidable(box, meldKey(index), place, (at, live) => { send({ type: 'place', meld: index, at, live }); }) : box;
}

function ownCard(id: number, stands: number | null, taken: number | null): HTMLElement {
  const shown = handled(standing(id, stands), id);
  shown.classList.toggle('must', id === taken);
  return shown;
}

function caption(ids: readonly number[], meld: Meld | null): string {
  if (meld !== null) return `${String(meldPoints(meld))} punti`;
  return ids.length < SHORTEST_MELD ? '' : 'non valida';
}

function pending(group: Draft, index: number, own: boolean, taken: number | null): HTMLElement {
  const box = own ? marked(make('div', 'group', ''), 'group', index) : make('div', 'group', '');
  const meld = makeMeld(group.cards);
  const shown = (id: number, stands: number | null): HTMLElement => own ? ownCard(id, stands, taken) : standing(id, stands);
  const row = make('div', 'row', '');
  row.append(...(meld === null ? group.cards.map(id => shown(id, null)) : meld.cards.map((id, at) => shown(id, represented(meld, at)))));
  box.append(row, make('span', '', caption(group.cards, meld)));
  return own ? slidable(box, groupKey(group.key), group.at, (at, live) => { restage(group.key, at, live); }) : box;
}

export function renderBoard(table: TableView, mine: boolean, seated: boolean): void {
  const drafts = mine ? laying.staged : table.draft;
  renderPiles(table, mine && table.phase === 'draw');
  arrange([
    ...table.melds.map((meld, index): Item => {
      const at = placeOf(table, index);
      return { key: meldKey(index), element: laid(meld, index, at, seated), at };
    }),
    ...drafts.map((group, index): Item => ({ key: groupKey(group.key), element: pending(group, index, mine, table.taken), at: group.at })),
  ]);
}
