import { type Advice, type Naming, staging, told } from '../game/advice.ts';
import { entry } from '../game/errors.ts';
import { isJoker, isPinella } from '../game/french.ts';
import { cardsOf, type Draft, withAnother, withGrown } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { meldsOf, sideOf } from '../game/sides.ts';
import { decide } from './decide.ts';
import { makeMeld } from './meld.ts';
import type { Play } from './moves.ts';
import { stuck } from './play.ts';
import type { TableView } from './table.ts';
import type { Variant } from './variant.ts';

const ROOM = 2;

interface Good {
  readonly group: Draft;
  readonly meld: Meld;
}

function joined(variant: Variant, groups: readonly Draft[], hand: readonly number[]): Draft[] | null {
  for (const [index, { cards }] of groups.entries()) {
    const id = hand.find(held => !isJoker(held) && makeMeld(variant, [...cards, held]) !== null);
    if (id !== undefined) return withGrown(groups, index, [id]);
  }
  return null;
}

function unjoined(groups: readonly Draft[], at: number, card: number): Draft[] {
  return withGrown(groups.map((group, index) => (index === at ? { ...group, cards: group.cards.filter(id => !isJoker(id)) } : group)), at, [card]);
}

function goodOf(variant: Variant, { draft }: TableView): Good[] {
  return draft.flatMap(group => {
    const meld = makeMeld(variant, group.cards);
    return meld === null ? [] : [{ group, meld }];
  });
}

function proposed(variant: Variant, table: TableView, seat: number): Play {
  if (table.phase === 'draw' || table.hand === null) return decide(variant, table, seat, []);
  const good = goodOf(variant, table);
  const groups = good.map(({ group }) => group);
  const staged = cardsOf(groups);
  const hand = table.hand.filter(id => !staged.includes(id));
  const melds = [...table.melds, ...good.map(({ meld }) => meld)];
  const owners = [...table.owners, ...good.map(() => sideOf(seat))];
  const left = { ...table, hand, melds, owners, must: table.must.filter(id => !staged.includes(id)), places: [...table.places, ...groups.map(({ at }) => at)], draft: [] };
  if (good.length > 0 && stuck(variant, hand, meldsOf(left, sideOf(seat))) !== null) return { type: 'stage', groups: groups.slice(0, -1), live: false };
  const move = decide(variant, left, seat, []);
  const at = 'meld' in move ? move.meld - table.melds.length : -1;
  if (move.type === 'lay') return { type: 'stage', groups: withAnother(groups, move.cards, move.at), live: false };
  if (move.type === 'attach' && at >= 0) return { type: 'stage', groups: withGrown(groups, at, move.cards), live: false };
  const more = move.type === 'discard' || (move.type === 'swap' && at >= 0) ? joined(variant, groups, hand.length > ROOM ? hand : []) : null;
  if (more !== null) return { type: 'stage', groups: more, live: false };
  if (move.type === 'swap' && at >= 0) return { type: 'stage', groups: unjoined(groups, at, move.card), live: false };
  return (move.type === 'discard' || move.type === 'undo') && groups.length < table.draft.length ? { type: 'stage', groups, live: false } : move;
}

export function suggested(variant: Variant, table: TableView, seat: number): Play {
  const move = proposed(variant, table, seat);
  if (move.type !== 'undo') return move;
  const groups = goodOf(variant, table).map(({ group }) => group);
  const drafts = [...groups.map(group => groups.filter(other => other !== group)), []];
  return drafts.map(draft => proposed(variant, { ...table, draft }, seat)).find(({ type }) => type !== 'undo') ?? move;
}

export function advise(variant: Variant, table: TableView, seat: number, naming: Naming): Advice {
  const move = suggested(variant, table, seat);
  switch (move.type) {
    case 'draw': return { text: 'pesca dal mazzo', cards: [], spot: 'stock' };
    case 'take': return { text: `tocca gli scarti e prendi da ${naming(move.card)} in poi`, cards: [move.card], spot: 'pile' };
    case 'undo': return { text: 'rimetti la carta segnata sugli scarti', cards: table.must, spot: 'pile' };
    case 'stage': return staging(table.draft, move.groups, naming);
    case 'attach': return told(`attacca ${move.cards.map(naming).join(', ')} alla combinazione segnata`, [...move.cards, ...entry(table.melds, move.meld, 'meld').cards]);
    case 'swap': return told(`scambia ${naming(move.card)} con ${entry(table.melds, move.meld, 'meld').cards.some(isPinella) ? 'la pinella segnata' : 'il jolly segnato'}`, [move.card, ...entry(table.melds, move.meld, 'meld').cards.filter(isJoker)]);
    case 'discard': return told(`scarta ${naming(move.card)}`, [move.card]);
    case 'lay': case 'place': throw new Error(`${move.type} is no advice`);
  }
}
