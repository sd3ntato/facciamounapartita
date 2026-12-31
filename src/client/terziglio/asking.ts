import { cardName } from '../../game/neapolitan.ts';
import { contractsOver } from '../../terziglio/calling.ts';
import { askable } from '../../terziglio/decide.ts';
import type { TableView } from '../../terziglio/table.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { type Choice, choice, renderAnswers } from '../asking.ts';
import { make } from '../dom.ts';
import { face } from '../face.ts';

function cardChoice(card: number): Choice {
  const button = make('button', 'pick', '');
  button.append(face(card));
  button.setAttribute('aria-label', `chiedi ${cardName(card)}`);
  return { button, choose: () => { answer({ type: 'ask', card }); } };
}

function choicesIn({ phase, best, hand }: TableView): Choice[] {
  if (phase === 'ask') return askable(hand ?? []).map(cardChoice);
  if (phase !== 'call') return [];
  return [choice('passo', () => { answer({ type: 'pass' }); }), ...contractsOver(best).map(contract => choice(contract, () => { answer({ type: 'bid', contract }); }))];
}

export function renderAsking({ you }: AnyView, table: TableView): void {
  renderAnswers(table.phase === 'ask' ? 'che carta chiedi?' : 'da solo contro due?', you !== null && table.turn === you ? choicesIn(table) : []);
}
