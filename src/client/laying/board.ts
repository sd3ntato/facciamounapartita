import type { Meld } from '../../game/meld.ts';
import { send } from '../channel.ts';
import { make } from '../dom.ts';
import { own as handled } from '../hand.ts';
import { type LaidTable, laying } from './laying.ts';
import { arrange, groupKey, type Item, meldKey, placeOf } from './layout.ts';
import { slidable } from './slide.ts';
import { marked } from './spots.ts';
import { restage } from './staging.ts';

export interface Reading {
  readonly cards: readonly HTMLSpanElement[];
  readonly caption: string;
}

export interface Drawing {
  readonly meld: (meld: Meld, index: number) => HTMLElement;
  readonly group: (cards: readonly number[]) => Reading;
  readonly must: readonly number[];
}

interface Pending {
  readonly key: number;
  readonly cards: readonly number[];
  readonly at: Item['at'];
}

function pending({ key, cards, at }: Pending, index: number, own: boolean, { group, must }: Drawing): HTMLElement {
  const box = make('div', 'group', '');
  const row = make('div', 'row', '');
  const reading = group(cards);
  for (const shown of reading.cards) {
    const id = Number(shown.dataset.card);
    row.append(own ? handled(shown, id) : shown);
    if (own) shown.classList.toggle('must', must.includes(id));
  }
  box.append(row, make('span', '', reading.caption));
  return own ? slidable(marked(box, 'group', index), groupKey(key), at, (to, live) => { restage(key, to, live); }) : box;
}

export function renderLaid(table: LaidTable, mine: boolean, seated: boolean, drawing: Drawing): void {
  const drafts = mine ? laying.staged : table.draft;
  arrange([
    ...table.melds.map((meld, index): Item => {
      const at = placeOf(table, index);
      const box = marked(drawing.meld(meld, index), 'meld', index);
      return { key: meldKey(index), element: seated ? slidable(box, meldKey(index), at, (to, live) => { send({ type: 'place', meld: index, at: to, live }); }) : box, at };
    }),
    ...drafts.map((group, index): Item => ({ key: groupKey(group.key), element: pending(group, index, mine, drawing), at: group.at })),
  ]);
}
