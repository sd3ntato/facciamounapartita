import { raisedTo } from '../../chiamata/calling.ts';
import { decide } from '../../chiamata/decide.ts';
import type { Play } from '../../chiamata/moves.ts';
import type { TableView } from '../../chiamata/table.ts';
import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { DECK, suitName } from '../../game/neapolitan.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { wireAnswers } from '../asking.ts';
import { weight } from '../briscola/weight.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { fanOf } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { tableOf, viewOf } from '../tables.ts';
import { arriving } from '../trick/receive.ts';
import { canThrow, takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderCalls } from './asking.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { theRank } from './names.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';

const GAME = 'briscola-in-5';

const settling = arriving([], (_, seat) => fanOf(seat));

function chiamataTable(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf(GAME, view).table;
}

function advised(play: Play, { best }: TableView, naming: Naming): Advice {
  switch (play.type) {
    case 'pass': return told('passa', []);
    case 'call': return told(`chiama ${theRank(play.rank)}`, []);
    case 'raise': return told(`sali a ${String(raisedTo(best, play.by))}`, []);
    case 'name': return told(`scegli ${suitName(play.suit)}`, []);
    case 'throw': return throwing(play, naming);
  }
}

export function openChiamata(): void {
  wireAnswers();
  openPage({
    game: GAME,
    lengths: { quick: 'si gioca una mano sola', full: 'si gioca un giro: cinque mani, una da mazziere a testa' },
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(canThrow, throwCard),
    look: table => look(chiamataTable(table)),
    arrive: (view, before, continuous) => {
      const settle = settling(view, before, continuous);
      forgetAnswer();
      return () => {
        settle();
        announce(view, tableIn(continuous), tableIn(view));
      };
    },
    rejected: () => {
      takeBack();
      forgetAnswer();
    },
    paint: (view, shown) => {
      const table = chiamataTable(shown);
      const own = thrown();
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], own === null ? [] : [own], []);
      renderCalls(view, table);
    },
    advise: (shown, seat, naming) => {
      const table = chiamataTable(shown);
      return advised(decide(table, seat), table, naming);
    },
    note: (view, table) => note(view, chiamataTable(table)),
    reached: (before, after, view) => reachedByHands(chiamataTable(before), chiamataTable(after), view, ''),
  });
}
