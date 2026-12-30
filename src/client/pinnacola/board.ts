import { ACE, isJoker, isPinella } from '../../game/french.ts';
import { type Meld, represented, SHORTEST_MELD } from '../../game/meld.ts';
import { isPoker, JOKERS, longRunOf, makeMeld } from '../../pinnacola/meld.ts';
import { total } from '../../pinnacola/score.ts';
import type { TableView } from '../../pinnacola/table.ts';
import type { Variant } from '../../pinnacola/variant.ts';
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

function badgeOf(variant: Variant, meld: Meld): Badge | null {
  if (isPoker(meld)) return { name: 'poker', clean: true };
  const run = longRunOf(variant, meld);
  if (run === null) return null;
  if (variant.name === 'pinella') return run === 'clean' ? { name: 'sesta', clean: true } : null;
  return run === 'clean' ? { name: 'pinnacola', clean: true } : { name: 'sporca', clean: false };
}

function shownCards({ low }: Variant, meld: Meld): HTMLSpanElement[] {
  const jokers = meld.kind === 'set' && meld.rank === JOKERS;
  const rankAt = (at: number): number => (meld.kind === 'run' && represented(meld, at) === low ? ACE : represented(meld, at));
  return meld.cards.map((id, at) => standing(id, isJoker(id) && !jokers ? rankAt(at) : null));
}

function laid(variant: Variant, meld: Meld, index: number, own: boolean): HTMLElement {
  const box = make('div', 'meld', '');
  const badge = badgeOf(variant, meld);
  box.append(...shownCards(variant, meld).map(shown => (isJoker(Number(shown.dataset.card)) && (own || !isPinella(Number(shown.dataset.card))) ? marked(shown, 'joker', index) : shown)));
  box.classList.toggle('theirs', !own);
  box.classList.toggle('burraco', badge !== null && meld.kind === 'run');
  if (badge !== null) box.append(make('small', badge.clean ? 'clean' : 'dirty', badge.name));
  return box;
}

function read(variant: Variant, cards: readonly number[]): Reading {
  const meld = makeMeld(variant, cards);
  if (meld === null) return { cards: cards.map(id => standing(id, null)), caption: cards.length < SHORTEST_MELD ? '' : 'non valida' };
  const badge = badgeOf(variant, meld);
  return { cards: shownCards(variant, meld), caption: `${String(total(variant, cards))} punti${badge === null ? '' : ` · ${badge.name}`}` };
}

export function renderBoard(variant: Variant, table: TableView, mine: boolean, you: number | null): void {
  renderHeap(table.stock, table.pile, mine && table.phase === 'draw');
  renderLaid(table, mine, you !== null, { meld: (meld, index) => laid(variant, meld, index, table.owners[index] === ownSide(you)), group: cards => read(variant, cards), must: table.must });
}
