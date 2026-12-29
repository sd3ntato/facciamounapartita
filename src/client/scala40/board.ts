import { isJoker } from '../../game/french.ts';
import { type Meld, represented, SHORTEST_MELD } from '../../game/meld.ts';
import { makeMeld } from '../../scala40/combine.ts';
import { meldPoints } from '../../scala40/meld.ts';
import type { TableView } from '../../scala40/table.ts';
import { make } from '../dom.ts';
import { type Reading, renderLaid } from '../laying/board.ts';
import { marked } from '../laying/spots.ts';
import { standing } from './face.ts';
import { owing } from './laying.ts';
import { renderPiles } from './piles.ts';

function laid(meld: Meld, index: number): HTMLElement {
  const box = make('div', 'meld', '');
  box.append(...meld.cards.map((id, at) => {
    const shown = standing(id, represented(meld, at));
    return isJoker(id) ? marked(shown, 'joker', index) : shown;
  }));
  return box;
}

function read(cards: readonly number[], scored: boolean): Reading {
  const meld = makeMeld(cards);
  if (meld === null) return { cards: cards.map(id => standing(id, null)), caption: cards.length < SHORTEST_MELD ? '' : 'non valida' };
  return { cards: meld.cards.map((id, at) => standing(id, represented(meld, at))), caption: scored ? `${String(meldPoints(meld))} punti` : '' };
}

export function renderBoard(table: TableView, mine: boolean, seated: boolean): void {
  const scored = table.game === 'scala40';
  renderPiles(table, mine && table.phase === 'draw');
  renderLaid(table, mine, seated, { meld: laid, group: cards => read(cards, scored), must: scored ? owing(table) : [] });
}
