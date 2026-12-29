import type { Suit } from '../../game/neapolitan.ts';
import { SUITS, suitName } from '../../game/neapolitan.ts';
import { type Word, WORDS } from '../../marafone/moves.ts';
import { wrongWord } from '../../marafone/play.ts';
import type { TableView } from '../../marafone/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { type Choice, choice, renderAnswers } from '../asking.ts';
import { changed, mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';
import { barring } from '../tressette/following.ts';
import { canThrow, throwAs, throwCard } from '../trick/throwing.ts';

let word: Word | null = null;

function leading({ phase, trick }: TableView): boolean {
  return phase === 'play' && trick.length === 0 && mine() && canThrow();
}

export function rule(shown: AnyTable, id: number): string | null {
  const table = tableOf('marafone', shown);
  return leading(table) && word !== null ? wrongWord(table.hand ?? [], id, word) : barring(table, id);
}

export function lay(id: number, from: DOMRect): void {
  const table = shownTable();
  if (word === null || table === null || !leading(tableOf('marafone', table))) throwCard(id, from);
  else throwAs({ type: 'lead', card: id, word }, id, from);
}

export function forgetWord(): void {
  word = null;
}

function naming(suit: Suit): Choice {
  return choice(suitName(suit), () => { answer({ type: 'name', suit }); });
}

function saying(own: Word): Choice {
  const said = choice(own, () => {
    word = word === own ? null : own;
    changed();
  });
  said.button.setAttribute('aria-pressed', String(word === own));
  return said;
}

export function renderSpeaking({ you }: AnyView, table: TableView): void {
  if (table.phase === 'name') renderAnswers('scegli la briscola', table.turn === you ? SUITS.map(naming) : []);
  else renderAnswers('vuoi dire qualcosa?', leading(table) ? WORDS.map(saying) : []);
}
