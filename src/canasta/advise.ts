import { type Advice, alike, type Naming, staging, told } from '../game/advice.ts';
import { entry } from '../game/errors.ts';
import { cardsOf, type Draft, withAnother, withGrown } from '../game/laid.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { decide, openers, placed } from './decide.ts';
import { makeMeld } from './meld.ts';
import type { Play } from './moves.ts';
import { stuck } from './play.ts';
import { openingAt, total } from './score.ts';
import type { TableView } from './table.ts';

function soundOf({ draft, melds, owners }: TableView, side: number): Draft[] {
  const ranks = new Set(meldsOf({ melds, owners }, side).map(({ rank }) => rank));
  return draft.filter(({ cards }) => {
    const rank = makeMeld(cards)?.rank;
    if (rank === undefined || ranks.has(rank)) return false;
    ranks.add(rank);
    return true;
  });
}

function opening(table: TableView, hand: readonly number[], seat: number, laid: readonly Draft[]): Draft[] | null {
  const needed = openingAt(entry(table.sides, sideOf(seat), 'side').score);
  if (meldsOf(table, sideOf(seat)).length > 0 || total(cardsOf(laid)) >= needed) return null;
  const groups = openers(hand, needed, table.players.length);
  return groups === null ? [] : placed(table, groups, seat, []);
}

export function suggested(table: TableView, seat: number): Play {
  const { hand } = table;
  if (table.phase === 'draw' || hand === null) return decide(table, seat, []);
  const own = sideOf(seat);
  const groups = soundOf(table, own);
  const wanted = opening(table, hand, seat, groups);
  if (wanted !== null) return wanted.length === 0 && table.draft.length === 0 ? decide(table, seat, []) : { type: 'stage', groups: wanted, live: false };
  const made = groups.map(({ cards }) => makeMeld(cards)).filter(meld => meld !== null);
  const staged = cardsOf(groups);
  const left = { ...table, hand: hand.filter(id => !staged.includes(id)), melds: [...table.melds, ...made], owners: [...table.owners, ...groups.map(() => own)], places: [...table.places, ...groups.map(({ at }) => at)], draft: [] };
  if (groups.length > 0 && stuck(left.hand, meldsOf(left, own), table.players.length) !== null) return { type: 'stage', groups: groups.slice(0, -1), live: false };
  const move = decide(left, seat, []);
  if (move.type === 'lay') return { type: 'stage', groups: move.groups.reduce((all, { cards, at }) => withAnother(all, cards, at), groups), live: false };
  const at = move.type === 'attach' ? move.meld - table.melds.length : -1;
  if (move.type === 'attach' && at >= 0) return { type: 'stage', groups: withGrown(groups, at, move.cards), live: false };
  return move.type === 'discard' && groups.length < table.draft.length ? { type: 'stage', groups, live: false } : move;
}

export function advise(table: TableView, seat: number, naming: Naming): Advice {
  const move = suggested(table, seat);
  switch (move.type) {
    case 'draw': return { text: 'pesca dal mazzo', cards: [], spot: 'stock' };
    case 'take': return { text: 'prendi il pozzo', cards: [], spot: 'pile' };
    case 'stage': return move.groups.length === table.draft.length && move.groups.every(group => table.draft.some(other => alike(other, group))) ? told('finisci il turno scartando', []) : staging(table.draft, move.groups, naming);
    case 'attach': return told(`attacca ${move.cards.map(naming).join(', ')} alla combinazione segnata`, [...move.cards, ...entry(table.melds, move.meld, 'meld').cards]);
    case 'discard': return told(`scarta ${naming(move.card)}`, [move.card]);
    case 'lay': case 'place': throw new Error(`${move.type} is no advice`);
  }
}
