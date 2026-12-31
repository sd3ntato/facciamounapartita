import { acceptable } from '../../belote/play.ts';
import type { TableView } from '../../belote/table.ts';
import { suitName } from '../../game/french.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { choice, renderAnswers } from '../asking.ts';

export function renderAsking({ you }: AnyView, table: TableView): void {
  const { phase, turn, players, passes } = table;
  const suits = phase === 'accept' && turn === you ? acceptable(table, players.length) : [];
  const first = passes < players.length;
  const question = first ? `briscola ${suits.map(suitName).join('')}?` : 'un altro seme come briscola?';
  renderAnswers(question, suits.length === 0 ? [] : [
    choice('passo', () => { answer({ type: 'pass' }); }),
    ...suits.map(suit => choice(first ? 'prendo' : suitName(suit), () => { answer({ type: 'accept', suit }); })),
  ]);
}
