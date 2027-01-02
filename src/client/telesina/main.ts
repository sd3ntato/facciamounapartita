import { topOf } from '../../game/betting.ts';
import { told } from '../../game/advice.ts';
import { DECK } from '../../game/french.ts';
import { decide } from '../../telesina/decide.ts';
import type { TableView } from '../../telesina/table.ts';
import type { AnyTable } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { betAdvice, renderBets, stay, wireBets } from '../betting/staking.ts';
import { throwInput } from '../dropping.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scala40/weight.ts';
import { changed, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, renderCovered } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'telesina';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

wireBets(() => {
  const table = shownTable();
  if (table !== null && topOf(mine(table).players) === 0) answer({ type: 'check' });
  else stay();
});
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: 'si giocano otto mani' },
  leveled: false,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(() => false, changed),
  kept: table => (mine(table).phase === 'bet' ? 'qui si punta e basta: le carte non si giocano' : null),
  look: table => look(mine(table)),
  arrive,
  rejected: forgetAnswer,
  paint: (view, shown) => {
    const table = mine(shown);
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], [], []);
    renderCovered(table);
    renderBets(view, table, 'checks');
  },
  advise: (shown, seat) => {
    const table = mine(shown);
    const play = decide(table, seat);
    return play.type === 'check' ? told('di’ parola', []) : betAdvice(play, table.players);
  },
  note: (view, table) => note(view, mine(table)),
  situation: (view, table) => situation(view, mine(table)),
  reached: (before, after, view) => reachedByHands(mine(before), mine(after), view, ''),
});
