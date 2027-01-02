import { type AsinoName, DECKS } from '../../asino/cards.ts';
import type { TableView } from '../../asino/table.ts';
import { told } from '../../game/advice.ts';
import type { AnyTable } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { send } from '../channel.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { changed, store } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, wireOffered } from './board.ts';
import { look } from './look.ts';
import { FACES } from './names.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arriving } from './receive.ts';

export function openAsino(game: AsinoName): void {
  const mine = (table: AnyTable): TableView => tableOf(game, table);
  store.order = 'rank';
  wireOffered();
  openPage({
    game,
    lengths: null,
    leveled: false,
    lesson: null,
    deck: DECKS[game],
    ...FACES[game],
    ...throwInput(() => false, changed),
    tap: card => {
      const { view } = store;
      const table = view?.table ?? null;
      if (table !== null && mine(table).source === view?.you) send({ type: 'nudge', card });
    },
    look: table => look(mine(table)),
    arrive: arriving(game),
    rejected: forgetAnswer,
    paint: (view, shown) => {
      const table = mine(shown);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], [], []);
      renderBoard(view, table);
    },
    advise: () => told('una carta vale l’altra', []),
    note: (view, table) => note(view, mine(table)),
    situation: null,
    reached: (before, after, view) => reachedGame(mine(before), mine(after), view),
  });
}
