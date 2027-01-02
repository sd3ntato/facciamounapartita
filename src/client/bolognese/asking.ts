import { contractsOver, declining } from '../../bolognese/calling.ts';
import { SPOKEN } from '../../bolognese/moves.ts';
import type { TableView } from '../../bolognese/table.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { type Choice, choice, renderAnswers } from '../asking.ts';
import { seatName } from '../seat.ts';

function choicesIn({ best }: TableView): Choice[] {
  return [choice(best === null ? 'passo' : 'va bene', () => { answer({ type: declining(best) }); }), ...contractsOver(best).map(contract => choice(SPOKEN[contract], () => { answer({ type: 'bid', contract }); }))];
}

export function renderAsking(view: AnyView, table: TableView): void {
  const { best, phase, turn } = table;
  renderAnswers(best === null ? 'da solo contro due?' : `${seatName(view, best.seat)} vuole il pozzo`, phase === 'call' && turn === view.you ? choicesIn(table) : []);
}
