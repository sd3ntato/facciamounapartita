import { told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../seven/decide.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyTable } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { wireAmounts } from '../betting/raises.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scopa/weight.ts';
import { changed } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, renderChoices, renderCovered } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'sette-e-mezzo';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function openSeven(): void {
  wireAmounts(chips => { answer({ type: 'stake', chips }); });
  element('more', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'more' }); });
  element('enough', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'stay' }); });
  openPage({
    game: GAME,
    lengths: { quick: 'si gioca un mazzo solo', full: 'si gioca un mazzo a testa' },
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(() => false, changed),
    kept: table => (mine(table).phase === 'stake' ? null : 'qui le carte non si giocano: chiedi carta o stai'),
    look: table => look(mine(table)),
    arrive,
    rejected: forgetAnswer,
    paint: (view, shown) => {
      const table = mine(shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], [], []);
      renderCovered(view, table);
      renderChoices(view, table);
    },
    advise: (table, seat) => {
      const play = decide(mine(table), seat);
      switch (play.type) {
        case 'stake': return told(`punta ${String(play.chips)}`, []);
        case 'more': return told('chiedi carta', []);
        case 'stay': return told('stai', []);
      }
    },
    note: (view, table) => note(view, mine(table)),
    situation: (view, table) => situation(view, mine(table)),
    reached: (before, after, view) => reachedByHands(mine(before), mine(after), view, ''),
  });
}
