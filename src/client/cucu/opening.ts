import { decide } from '../../cucu/decide.ts';
import type { TableView } from '../../cucu/table.ts';
import { told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import type { AnyTable } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scopa/weight.ts';
import { changed } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, renderChoices } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'cucu';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function openCucu(): void {
  element('keep', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'hold' }); });
  element('exchange', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'trade' }); });
  openPage({
    game: GAME,
    lengths: { quick: 'si gioca con 3 vite a testa', full: 'si gioca con 5 vite a testa' },
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(() => false, changed),
    look: table => look(mine(table)),
    arrive,
    rejected: forgetAnswer,
    paint: (view, shown) => {
      const table = mine(shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], [], []);
      renderChoices(view, table);
    },
    advise: shown => {
      const table = mine(shown);
      if (decide(table).type === 'hold') return told('tieni la tua carta', []);
      return table.turn === table.dealer ? { text: 'pesca dal mazzo', cards: [], spot: 'stock' } : told('cambia la carta', []);
    },
    note: (view, table) => note(view, mine(table)),
    situation: (view, table) => situation(view, mine(table)),
    reached: (before, after, view) => reachedGame(mine(before), mine(after), view),
  });
}
