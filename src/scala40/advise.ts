import { type Advice, alike, type Naming, staging, told } from '../game/advice.ts';
import { entry } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { decide, nextPlay } from './bot/decide.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';

export interface Bot {
  readonly decide: (table: TableView, seat: number, watching: readonly number[]) => Play;
  readonly nextPlay: (table: TableView, seat: number, watching: readonly number[]) => Play | null;
}

export function suggestedBy({ decide, nextPlay }: Bot, table: TableView, seat: number): Play {
  if (table.phase === 'draw') return decide(table, seat, []);
  const first = nextPlay(table, seat, []);
  const laid = first?.type === 'stage' && first.groups.length === table.draft.length && first.groups.every(group => table.draft.some(own => alike(own, group)));
  const move = laid ? nextPlay({ ...table, draft: first.groups }, seat, []) : first;
  if (move !== null) return move;
  if (table.draft.length > 0 && nextPlay({ ...table, draft: [] }, seat, []) !== null) return { type: 'stage', groups: [], live: false };
  if (table.taken === null) throw new Error('there is no legal way to end this turn');
  return { type: 'undo' };
}

export function suggested(table: TableView, seat: number): Play {
  return suggestedBy({ decide, nextPlay }, table, seat);
}

export function worded(move: Play, table: TableView, naming: Naming): Advice {
  switch (move.type) {
    case 'draw': return { text: 'pesca dal mazzo', cards: [], spot: 'stock' };
    case 'take': return { text: 'prendi la carta dal pozzo', cards: [], spot: 'pile' };
    case 'undo': return { text: 'rimetti la carta presa sul pozzo', cards: table.taken === null ? [] : [table.taken], spot: 'pile' };
    case 'stage': return staging(table.draft, move.groups, naming);
    case 'attach': return told(`attacca ${move.cards.map(naming).join(', ')} alla combinazione segnata`, [...move.cards, ...entry(table.melds, move.meld, 'meld').cards]);
    case 'swap': return told(`scambia ${naming(move.card)} con il jolly segnato`, [move.card, ...entry(table.melds, move.meld, 'meld').cards.filter(isJoker)]);
    case 'discard': return told(`scarta ${naming(move.card)}`, [move.card]);
    case 'place': throw new Error('moving a meld is no advice');
  }
}

export function advise(table: TableView, seat: number, naming: Naming): Advice {
  return worded(suggested(table, seat), table, naming);
}
