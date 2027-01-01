import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { DECK, suitName } from '../../game/neapolitan.ts';
import { decide } from '../../marafone/decide.ts';
import type { Play } from '../../marafone/moves.ts';
import { TARGET } from '../../marafone/play.ts';
import type { TableView } from '../../marafone/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { wireAnswers } from '../asking.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { fanOf } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { seatStatus } from '../seat.ts';
import { tableOf, tableIn } from '../tables.ts';
import { ownTurn } from '../tressette/following.ts';
import { weight } from '../tressette/weight.ts';
import { following, renderBarred } from '../trick/following.ts';
import { note } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import { canThrow, takeBack, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { forgetWord, lay, renderSpeaking, rule } from './speaking.ts';

const GAME = 'marafone';

const settling = arriving([], (_, seat) => fanOf(seat));

function advised(play: Play, naming: Naming): Advice {
  switch (play.type) {
    case 'name': return told(`scegli ${suitName(play.suit)}`, []);
    case 'lead': return told(`gioca ${naming(play.card)} e di’ ${play.word}`, [play.card]);
    case 'throw': return throwing(play, naming);
  }
}

function noteOf(view: AnyView, table: TableView): string {
  if (table.phase === 'name' && table.turn !== view.you) return `${seatStatus(view, table.turn)} sceglie la briscola`;
  return note(view, table, table.phase === 'name' ? 'scegli la briscola' : ownTurn(table));
}

wireAnswers();
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(canThrow, following(rule, lay)),
  look: table => look(tableOf(GAME, table)),
  arrive: (view, before, continuous) => {
    const settle = settling(view, before, continuous);
    const now = tableIn(GAME, view);
    forgetAnswer();
    if (now?.phase !== 'play' || now.turn !== view.you || now.trick.length > 0) forgetWord();
    return () => {
      settle();
      announce(tableIn(GAME, continuous), now);
    };
  },
  rejected: () => {
    takeBack();
    forgetAnswer();
  },
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], []);
    renderBarred(rule, table);
    renderSpeaking(view, table);
  },
  advise: (table, seat, naming) => advised(decide(tableOf(GAME, table), seat), naming),
  note: (view, table) => noteOf(view, tableOf(GAME, table)),
  situation: (view, table) => situation(view, tableOf(GAME, table)),
  reached: (before, after, view) => reachedByHands(tableOf(GAME, before), tableOf(GAME, after), view, ''),
});
