import { DECK } from '../../game/neapolitan.ts';
import { throwing } from '../../game/advice.ts';
import { decide } from '../../tressette/decide.ts';
import { TARGET } from '../../tressette/score.ts';
import type { TressetteName } from '../../tressette/state.ts';
import type { AnyTable } from '../../views.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { following, renderBarred } from '../trick/following.ts';
import { note } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import type { TrickTable } from '../trick/tables.ts';
import { canThrow, takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderBoard } from './board.ts';
import { newCalls } from './calling.ts';
import { barring, ownTurn } from './following.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { tressetteIn, tressetteTable } from './tables.ts';
import { weight } from './weight.ts';

function drawnBy(table: TrickTable, seat: number): string {
  const drawn = tressetteTable(table).drawn.find(one => one.seat === seat);
  if (drawn === undefined) throw new Error(`seat ${String(seat)} has not drawn`);
  return `#drawn [data-card="${String(drawn.card)}"]`;
}

const arrive = arriving([], drawnBy);

function rule(table: AnyTable, id: number): string | null {
  return barring(tressetteTable(table), id);
}

export function openTressette(game: TressetteName): void {
  const losing = game === 'tressette-a-perdere';
  openPage({
    game,
    lengths: { quick: 'si gioca una mano sola', full: losing ? `a ${String(TARGET)} punti si finisce, vince chi ne ha meno` : `si arriva a ${String(TARGET)} punti` },
    leveled: true,
    lesson: null,
    deck: DECK,
    picture,
    weight,
    ...throwInput(canThrow, following(rule, throwCard)),
    look: table => look(tressetteTable(table)),
    arrive: (view, before, continuous) => {
      const settle = arrive(view, before, continuous);
      const calls = newCalls(tressetteIn(continuous), tressetteIn(view));
      return () => {
        settle();
        announce(calls);
      };
    },
    rejected: takeBack,
    paint: (view, shown) => {
      const table = tressetteTable(shown);
      const sent = thrown();
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], sent === null ? [] : [sent], []);
      renderBarred(rule, table);
    },
    advise: (table, seat, naming) => throwing(decide(tressetteTable(table), seat), naming),
    note: (view, shown) => {
      const table = tressetteTable(shown);
      return note(view, table, ownTurn(table));
    },
    situation: (view, shown) => situation(view, tressetteTable(shown)),
    reached: (before, after, view) => reachedByHands(tressetteTable(before), tressetteTable(after), view, ''),
  });
}
