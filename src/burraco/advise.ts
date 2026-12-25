import { type Advice, type Naming, staging, told } from '../game/advice.ts';
import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { decide } from './decide.ts';
import { makeMeld } from './meld.ts';
import type { Play } from './moves.ts';
import { stuck } from './play.ts';
import { meldsOf, sideOf } from './state.ts';
import type { TableView } from './table.ts';

interface Good {
  readonly group: Draft;
  readonly meld: Meld;
}

function goodOf(table: TableView, seat: number): Good[] {
  const ranks = new Set(meldsOf(table, sideOf(seat)).filter(meld => meld.kind === 'set').map(({ rank }) => rank));
  return table.draft.flatMap(group => {
    const meld = makeMeld(group.cards);
    if (meld === null || (meld.kind === 'set' && ranks.has(meld.rank))) return [];
    if (meld.kind === 'set') ranks.add(meld.rank);
    return [{ group, meld }];
  });
}

function keyAfter(groups: readonly Draft[]): number {
  return Math.max(-1, ...groups.map(({ key }) => key)) + 1;
}

export function suggested(table: TableView, seat: number): Play {
  if (table.phase === 'draw' || table.hand === null) return decide(table, seat, []);
  const good = goodOf(table, seat);
  const groups = good.map(({ group }) => group);
  const staged = groups.flatMap(({ cards }) => cards);
  const hand = table.hand.filter(id => !staged.includes(id));
  const melds = [...table.melds, ...good.map(({ meld }) => meld)];
  const own = sideOf(seat);
  const owners = [...table.owners, ...good.map(() => own)];
  const { pot } = entry(table.sides, own, 'side');
  if (good.length > 0 && stuck(hand, { pot, melds: meldsOf({ melds, owners }, own) }, table.barred) !== null) return { type: 'stage', groups: groups.slice(0, -1), live: false };
  const move = decide({ ...table, hand, melds, owners, places: [...table.places, ...groups.map(({ at }) => at)], draft: [] }, seat, []);
  if (move.type === 'lay') return { type: 'stage', groups: [...groups, { key: keyAfter(groups), cards: move.cards, at: move.at }], live: false };
  const grown = move.type === 'attach' ? move.meld - table.melds.length : -1;
  if (move.type === 'attach' && grown >= 0) return { type: 'stage', groups: groups.map((group, index) => (index === grown ? { ...group, cards: [...group.cards, ...move.cards] } : group)), live: false };
  return move.type === 'discard' && groups.length < table.draft.length ? { type: 'stage', groups, live: false } : move;
}

export function advise(table: TableView, seat: number, naming: Naming): Advice {
  const move = suggested(table, seat);
  switch (move.type) {
    case 'draw': return { text: 'pesca dal mazzo', cards: [], spot: 'stock' };
    case 'take': return { text: 'prendi gli scarti', cards: [], spot: 'pile' };
    case 'stage': return staging(table.draft, move.groups, naming);
    case 'attach': return told(`attacca ${move.cards.map(naming).join(', ')} alla combinazione segnata`, [...move.cards, ...entry(table.melds, move.meld, 'meld').cards]);
    case 'discard': return told(`scarta ${naming(move.card)}`, [move.card]);
    case 'lay': case 'place': throw new Error(`${move.type} is no advice`);
  }
}
