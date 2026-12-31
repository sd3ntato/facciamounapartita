import { burracoOf, makeMeld, wildOf } from '../../burraco/meld.ts';
import { total } from '../../burraco/score.ts';
import { teamOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import { type Meld, represented, SHORTEST_MELD } from '../../game/meld.ts';
import { make } from '../dom.ts';
import { standing } from '../french.ts';
import { type Reading, renderLaid } from '../laying/board.ts';
import { renderPiles } from './piles.ts';

const NAMES = { clean: 'pulito', dirty: 'sporco' } as const;

function shownCards(meld: Meld): HTMLSpanElement[] {
  const wild = wildOf(meld);
  return meld.cards.map((id, at) => standing(id, id === wild ? represented(meld, at) : null));
}

function laid(meld: Meld, own: boolean): HTMLElement {
  const box = make('div', 'meld', '');
  const burraco = burracoOf(meld);
  box.append(...shownCards(meld));
  box.classList.toggle('theirs', !own);
  box.classList.toggle('burraco', burraco !== null);
  if (burraco !== null) box.append(make('small', burraco, NAMES[burraco]));
  return box;
}

function read(cards: readonly number[]): Reading {
  const meld = makeMeld(cards);
  if (meld === null) return { cards: cards.map(id => standing(id, null)), caption: cards.length < SHORTEST_MELD ? '' : 'non valida' };
  const burraco = burracoOf(meld);
  return { cards: shownCards(meld), caption: `${String(total(cards))} punti${burraco === null ? '' : ` · ${NAMES[burraco]}`}` };
}

export function renderBoard(table: TableView, mine: boolean, you: number | null): void {
  const own = teamOf(table, you ?? 0);
  renderPiles(table, mine && table.phase === 'draw');
  renderLaid(table, mine, you !== null, { meld: (meld, index) => laid(meld, table.owners[index] === own), group: read, must: [] });
}
