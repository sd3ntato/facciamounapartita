import { told } from '../../game/advice.ts';
import { decide } from '../../fair/decide.ts';
import { FIGURES, figure } from '../../fair/figures.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { wireRaises } from '../betting/raises.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { changed, mine, shownTable } from '../store.ts';
import { renderBoard, renderLost, renderOffers } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { fairTable, GAME } from './tables.ts';

function canOffer(): boolean {
  const table = shownTable();
  return table !== null && fairTable(table).phase === 'market' && mine();
}

function offer(card: number): void {
  if (canOffer()) answer({ type: 'offer', card });
  changed();
}

export function openFair(): void {
  wireRaises();
  openPage({
    game: GAME,
    lengths: null,
    leveled: false,
    lesson: null,
    deck: FIGURES,
    picture: id => ({ src: `/figure/${figure(id).file}.svg`, alt: figure(id).name }),
    weight: id => id,
    ...throwInput(canOffer, offer),
    look: table => look(fairTable(table)),
    arrive,
    rejected: forgetAnswer,
    paint: (view, shown) => {
      const table = fairTable(shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], [], []);
      renderLost(table);
      renderOffers(view, table);
    },
    advise: (shown, seat, naming) => {
      const table = fairTable(shown);
      const play = decide(table, seat);
      switch (play.type) {
        case 'pass': return told(table.phase === 'market' ? 'non vendere' : 'passa', []);
        case 'raise': return told(`${table.lot?.best === null ? 'offri' : 'rilancia di'} ${String(play.by)}`, []);
        case 'offer': return told(`vendi ${naming(play.card)}`, [play.card]);
      }
    },
    note: (view, table) => note(view, fairTable(table)),
    situation: (view, table) => situation(view, fairTable(table)),
    reached: (before, after, view) => reachedGame(fairTable(before), fairTable(after), view),
  });
}
