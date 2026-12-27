import { DECK } from '../../game/neapolitan.ts';
import { throwing } from '../../game/advice.ts';
import { decide } from '../../tressette/decide.ts';
import { TARGET } from '../../tressette/score.ts';
import type { TableView } from '../../tressette/table.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { tableOf, viewOf } from '../tables.ts';
import { note } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import type { TrickTable } from '../trick/tables.ts';
import { canThrow, takeBack, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderBoard } from './board.ts';
import { newCalls } from './calling.ts';
import { follow, renderBarred, ruleFor } from './following.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { weight } from './weight.ts';

const GAME = 'tressette';

function drawnBy(table: TrickTable, seat: number): string {
  const drawn = tableOf(GAME, table).drawn.find(one => one.seat === seat);
  if (drawn === undefined) throw new Error(`seat ${String(seat)} has not drawn`);
  return `#drawn [data-card="${String(drawn.card)}"]`;
}

const arrive = arriving([], drawnBy);

function own(table: TableView): string {
  return ruleFor(table)?.replace('devi rispondere', 'rispondi') ?? 'gioca una carta';
}

openPage({
  game: GAME,
  paired: true,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(canThrow, follow),
  look: table => look(tableOf(GAME, table)),
  arrive: (view, before, continuous) => {
    const settle = arrive(view, before, continuous);
    const calls = newCalls(continuous === null ? null : viewOf(GAME, continuous).table, viewOf(GAME, view).table);
    return () => {
      settle();
      announce(calls);
    };
  },
  rejected: takeBack,
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const sent = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], sent === null ? [] : [sent], null);
    renderBarred(table);
  },
  advise: (table, seat, naming) => throwing(decide(tableOf(GAME, table), seat), naming),
  note: (view, shown) => {
    const table = tableOf(GAME, shown);
    return note(view, table, own(table));
  },
  reached: (before, after, view) => reachedByHands(tableOf(GAME, before), tableOf(GAME, after), view, ''),
});
