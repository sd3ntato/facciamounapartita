import { type Advice, called, type Naming, told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../rubamazzo/decide.ts';
import type { Play } from '../../rubamazzo/moves.ts';
import type { TableView } from '../../rubamazzo/table.ts';
import type { AnyTable } from '../../views.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import type { Look } from '../page.ts';
import { weight } from '../scopa/weight.ts';
import { tableOf } from '../tables.ts';
import { laying, layInput, takeBack } from '../taking/laying.ts';
import { arriving } from '../taking/receive.ts';
import { playsOf, renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';

const GAME = 'rubamazzo';
const looked = (table: AnyTable): Look => look(tableOf(GAME, table));

function advised(play: Play, { players }: TableView, naming: Naming): Advice {
  if (play.type === 'steal') return told(`gioca ${naming(play.card)} e ruba il mazzo`, [play.card, ...[players[play.from]?.top ?? null].filter(top => top !== null)]);
  return told(`gioca ${naming(play.card)}${play.take.length === 0 ? '' : ` e prendi ${called(play.take, naming)}`}`, [play.card, ...play.take]);
}

export function openRubamazzo(): void {
  openPage({
    game: GAME,
    lengths: null,
    leveled: true,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...layInput(playsOf),
    look: looked,
    arrive: arriving(looked),
    rejected: takeBack,
    paint: (view, shown) => {
      const table = tableOf(GAME, shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], laying.laid === null ? [] : [laying.laid.card], laying.choice === null ? [] : [laying.choice.card]);
    },
    advise: (shown, seat, naming) => {
      const table = tableOf(GAME, shown);
      return advised(decide(table, seat), table, naming);
    },
    note: (view, table) => note(view, tableOf(GAME, table)),
    situation: (view, table) => situation(view, tableOf(GAME, table)),
    reached: (before, after, view) => reachedGame(tableOf(GAME, before), tableOf(GAME, after), view),
  });
}
