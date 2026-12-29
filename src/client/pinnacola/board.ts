import { isJoker } from '../../game/french.ts';
import { type Meld, represented, SHORTEST_MELD } from '../../game/meld.ts';
import { isPoker, JOKERS, makeMeld, pinnacolaOf } from '../../pinnacola/meld.ts';
import { total } from '../../pinnacola/score.ts';
import type { TableView } from '../../pinnacola/table.ts';
import { make } from '../dom.ts';
import { standing } from '../french.ts';
import { type Reading, renderLaid } from '../laying/board.ts';
import { renderHeap } from '../laying/heap.ts';
import { ownSide } from '../laying/siding.ts';
import { marked } from '../laying/spots.ts';

interface Badge {
  readonly name: string;
  readonly clean: boolean;
}

function badgeOf(meld: Meld): Badge | null {
  if (isPoker(meld)) return { name: 'poker', clean: true };
  const pinnacola = pinnacolaOf(meld);
  if (pinnacola === null) return null;
  return pinnacola === 'clean' ? { name: 'pinnacola', clean: true } : { name: 'sporca', clean: false };
}

function shownCards(meld: Meld): HTMLSpanElement[] {
  const jokers = meld.kind === 'set' && meld.rank === JOKERS;
  return meld.cards.map((id, at) => standing(id, isJoker(id) && !jokers ? represented(meld, at) : null));
}

function laid(meld: Meld, index: number, own: boolean): HTMLElement {
  const box = make('div', 'meld', '');
  const badge = badgeOf(meld);
  box.append(...shownCards(meld).map(shown => (isJoker(Number(shown.dataset.card)) ? marked(shown, 'joker', index) : shown)));
  box.classList.toggle('theirs', !own);
  box.classList.toggle('burraco', pinnacolaOf(meld) !== null);
  if (badge !== null) box.append(make('small', badge.clean ? 'clean' : 'dirty', badge.name));
  return box;
}

function read(cards: readonly number[]): Reading {
  const meld = makeMeld(cards);
  if (meld === null) return { cards: cards.map(id => standing(id, null)), caption: cards.length < SHORTEST_MELD ? '' : 'non valida' };
  const badge = badgeOf(meld);
  return { cards: shownCards(meld), caption: `${String(total(cards))} punti${badge === null ? '' : ` · ${badge.name}`}` };
}

export function renderBoard(table: TableView, mine: boolean, you: number | null): void {
  renderHeap(table.stock, table.pile, mine && table.phase === 'draw');
  renderLaid(table, mine, you !== null, { meld: (meld, index) => laid(meld, index, table.owners[index] === ownSide(you)), group: read, must: table.must });
}
