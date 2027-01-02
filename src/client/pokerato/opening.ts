import { DECK } from '../../game/french.ts';
import { bet } from '../../pokerato/decide.ts';
import { laidOf, type TableView } from '../../pokerato/table.ts';
import { advise } from '../../ramino/advise.ts';
import { makeMeld } from '../../scala40/combine.ts';
import type { AnyTable } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { betAdvice, renderBets, stay, wireBets } from '../betting/staking.ts';
import { send } from '../channel.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { act } from '../scala40/intents.ts';
import { weight } from '../scala40/weight.ts';
import { mine } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'ramino-pokerato';

function own(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function openPokerato(): void {
  wireLaid(() => { send({ type: 'take' }); });
  wireBets(stay);
  const input = laidInput(() => null, act, makeMeld);
  openPage({
    game: GAME,
    lengths: { quick: 'si gioca una mano sola', full: 'si giocano quattro mani' },
    leveled: false,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...input,
    rejected: reason => {
      forgetAnswer();
      input.rejected(reason);
    },
    look: table => look(own(table)),
    arrive,
    paint: (view, shown) => {
      const table = own(shown);
      renderBoard(view, table, mine());
      renderOutcome(view, table);
      renderHand(table.hand ?? [], stagedCards(), []);
      renderBets(view, table, 'passes');
    },
    advise: (shown, seat, naming) => {
      const table = own(shown);
      if (table.phase === 'bet') return betAdvice(bet(table, seat), table.players);
      return advise({ ...laidOf(table), draft: laying.staged }, seat, naming);
    },
    note: (view, table) => note(view, own(table)),
    situation: (view, table) => situation(view, own(table)),
    reached: (before, after, view) => reachedByHands(own(before), own(after), view, closer(view, own(after).outcome?.closer ?? null)),
  });
}
