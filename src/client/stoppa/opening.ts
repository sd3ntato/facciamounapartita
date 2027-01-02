import { told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../stoppa/decide.ts';
import { forgetAnswer } from '../answering.ts';
import { betAdvice, renderBets, stay, wireBets } from '../betting/staking.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scopa/weight.ts';
import { renderBoard, renderCounted } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { canStart, started, startWith, takeBack } from './starting.ts';
import { stoppaTable } from './tables.ts';

export function openStoppa(): void {
  wireBets(stay);
  openPage({
    game: 'stoppa',
    lengths: { quick: 'si gioca una mano sola', full: 'si gioca un giro: quattro mani, una da mazziere a testa' },
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(canStart, startWith),
    kept: table => (stoppaTable(table).phase === 'bet' ? 'adesso si punta: le carte si giocano dopo' : null),
    look: table => look(stoppaTable(table)),
    arrive,
    rejected: () => {
      takeBack();
      forgetAnswer();
    },
    paint: (view, shown) => {
      const table = stoppaTable(shown);
      const own = started();
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], own === null ? [] : [own], []);
      renderCounted(table);
      renderBets(view, table, 'passes');
    },
    advise: (shown, seat, naming) => {
      const table = stoppaTable(shown);
      const play = decide(table, seat);
      return play.type === 'open' ? told(`parti da ${naming(play.card)}`, [play.card]) : betAdvice(play, table.players);
    },
    note: (view, table) => note(view, stoppaTable(table)),
    situation: (view, table) => situation(view, stoppaTable(table)),
    reached: (before, after, view) => reachedByHands(stoppaTable(before), stoppaTable(after), view, ''),
  });
}
