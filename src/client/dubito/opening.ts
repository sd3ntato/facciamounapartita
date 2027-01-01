import { DECK, rankOf } from '../../dubito/cards.ts';
import { decide } from '../../dubito/decide.ts';
import { MOST } from '../../dubito/moves.ts';
import type { TableView } from '../../dubito/table.ts';
import { told } from '../../game/advice.ts';
import { entry } from '../../game/errors.ts';
import type { AnyTable } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { keepPicked, renderPicked, toggle } from '../picking.ts';
import { weight } from '../scala40/weight.ts';
import { shownTable, store } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, renderChoices } from './board.ts';
import { look } from './look.ts';
import { claimed, rankName } from './names.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { canLay, layPicked, layWith } from './picking.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'dubito';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

function doubt(): void {
  const table = shownTable();
  const claim = table === null ? null : mine(table).claim;
  if (claim !== null) answer({ type: 'doubt', rank: claim.rank });
}

export function openDubito(): void {
  store.order = 'rank';
  element('doubt', HTMLButtonElement).addEventListener('click', doubt);
  element('lay', HTMLButtonElement).addEventListener('click', layPicked);
  openPage({
    game: GAME,
    lengths: null,
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(canLay, layWith),
    tap: id => { toggle(id, MOST); },
    look: table => look(mine(table)),
    arrive,
    rejected: forgetAnswer,
    paint: (view, shown) => {
      const table = mine(shown);
      keepPicked(table.hand, table.phase !== 'over');
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], [], []);
      renderPicked();
      renderChoices(view, table);
    },
    advise: shown => {
      const table = mine(shown);
      const play = decide(table);
      if (play.type === 'doubt') return told('dubita', []);
      const first = entry(play.cards, 0, 'card');
      if (rankOf(first) === table.rank) return told(`cala ${claimed(table.rank, play.cards.length)}`, play.cards);
      return told(`cala la carta segnata e di’ ${rankName(table.rank, 1)}`, play.cards);
    },
    note: (view, table) => note(view, mine(table)),
    situation: (view, table) => situation(view, mine(table)),
    reached: (before, after, view) => reachedGame(mine(before), mine(after), view),
  });
}
