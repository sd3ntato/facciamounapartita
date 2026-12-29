import { canastaOf, makeMeld } from '../../canasta/meld.ts';
import { total } from '../../canasta/score.ts';
import type { TableView } from '../../canasta/table.ts';
import { type Meld, SHORTEST_MELD } from '../../game/meld.ts';
import { make } from '../dom.ts';
import { standing } from '../french.ts';
import { type Reading, renderLaid } from '../laying/board.ts';
import { renderPiles } from '../laying/piles.ts';
import { ownSide } from '../laying/siding.ts';

const NAMES = { natural: 'naturale', mixed: 'mista' } as const;

function shownCards({ cards }: Meld): HTMLSpanElement[] {
  return cards.map(id => standing(id, null));
}

function laid(meld: Meld, own: boolean): HTMLElement {
  const box = make('div', 'meld', '');
  const canasta = canastaOf(meld);
  box.append(...shownCards(meld));
  box.classList.toggle('theirs', !own);
  box.classList.toggle('burraco', canasta !== null);
  if (canasta !== null) box.append(make('small', canasta === 'natural' ? 'clean' : 'dirty', NAMES[canasta]));
  return box;
}

function read(cards: readonly number[]): Reading {
  const meld = makeMeld(cards);
  if (meld === null) return { cards: cards.map(id => standing(id, null)), caption: cards.length < SHORTEST_MELD ? '' : 'non valida' };
  const canasta = canastaOf(meld);
  return { cards: shownCards(meld), caption: `${String(total(cards))} punti${canasta === null ? '' : ` · ${NAMES[canasta]}`}` };
}

export function renderBoard(table: TableView, mine: boolean, you: number | null): void {
  const { stock, pile, discard, frozen, phase, owners } = table;
  const drawing = mine && phase === 'draw';
  renderPiles({ stock: `mazzo ${String(stock)}`, pile: `${frozen ? 'congelato' : 'pozzo'} ${String(pile)}`, top: discard === null ? [] : [discard] }, drawing, drawing && pile > 0);
  renderLaid(table, mine, you !== null, { meld: (meld, index) => laid(meld, owners[index] === ownSide(you)), group: read, must: [] });
}
