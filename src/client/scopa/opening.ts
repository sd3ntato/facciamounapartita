import { called, told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../scopa/decide.ts';
import { targetOf } from '../../scopa/score.ts';
import type { ScopaName } from '../../scopa/state.ts';
import type { AnyTable } from '../../views.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import type { Look } from '../page.ts';
import { laying, layInput, takeBack } from '../taking/laying.ts';
import { arriving } from '../taking/receive.ts';
import { playsOf, renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { scopaTable } from './tables.ts';
import { weight } from './weight.ts';

const looked = (table: AnyTable): Look => look(scopaTable(table));

export function openScopa(game: ScopaName): void {
  openPage({
    game,
    lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(targetOf(game))} punti` },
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
      const table = scopaTable(shown);
      renderBoard(view, table);
      renderOutcome(view, table);
      renderHand(table.hand ?? [], laying.laid === null ? [] : [laying.laid.card], laying.choice === null ? [] : [laying.choice.card]);
    },
    advise: (table, _, naming) => {
      const { card, take } = decide(scopaTable(table));
      return told(`gioca ${naming(card)}${take.length === 0 ? '' : ` e prendi ${called(take, naming)}`}`, [card, ...take]);
    },
    note: (view, table) => note(view, scopaTable(table)),
    situation: (view, table) => situation(view, scopaTable(table)),
    reached: (before, after, view) => reachedByHands(scopaTable(before), scopaTable(after), view, ''),
  });
}
