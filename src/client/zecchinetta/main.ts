import { told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../zecchinetta/decide.ts';
import type { TableView } from '../../zecchinetta/table.ts';
import type { AnyTable } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { wireAmounts } from '../betting/raises.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scopa/weight.ts';
import { changed, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';
import { aimIn, renderBoard, wireLanes } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';

const GAME = 'zecchinetta';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

wireLanes();
element('fold', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'pass' }); });
wireAmounts(chips => {
  const table = shownTable();
  const card = table === null ? null : aimIn(mine(table));
  if (card !== null) answer({ type: 'stake', card, chips });
});
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano a testa', full: 'si giocano tre mani a testa' },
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
    renderOutcome(view, table);
    renderHand([], [], []);
    renderBoard(view, table);
  },
  advise: (table, seat, naming) => {
    const shown = mine(table);
    const play = decide(shown, seat);
    if (play.type === 'pass') return told('passa, o punta quanto vuoi: è solo fortuna', []);
    const { card, chips } = play;
    return told(card === aimIn(shown) ? `punta ${String(chips)} su ${naming(card)}` : `tocca ${naming(card)} e punta ${String(chips)}`, [card]);
  },
  note: (view, table) => note(view, mine(table)),
  situation: null,
  reached: (before, after, view) => reachedGame(mine(before), mine(after), view),
});
