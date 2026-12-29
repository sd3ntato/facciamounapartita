import { alike } from '../../game/advice.ts';
import { card, isPlain, positions } from '../../game/french.ts';
import { cardsOf } from '../../game/laid.ts';
import { clamp } from '../../geometry.ts';
import { makeMeld } from '../../machiavelli/meld.ts';
import { sound } from '../../machiavelli/play.ts';
import { solve } from '../../machiavelli/solve.ts';
import type { TableView } from '../../machiavelli/table.ts';
import { laying, type Staged, stagedCards } from '../laying/laying.ts';
import { rearrange } from '../laying/staging.ts';

const ASIDE = 0.12;

function rankOf(id: number): number {
  const held = card(id);
  return isPlain(held) ? positions(held.rank)[0] ?? 0 : 0;
}

export function inRow(cards: readonly number[]): readonly number[] {
  return makeMeld(cards)?.cards ?? [...cards].sort((one, other) => rankOf(one) - rankOf(other) || one - other);
}

function parted(group: Staged, pieces: readonly (readonly number[])[]): Staged[] {
  return pieces.map((cards, index) => ({ key: index === 0 ? group.key : laying.keys++, cards: [...cards], at: { x: clamp(group.at.x + index * ASIDE, 0, 1), y: group.at.y } }));
}

export function played({ settled }: TableView): number {
  return stagedCards().length - cardsOf(settled).length;
}

export function finished(table: TableView): boolean {
  return played(table) > 0 && sound(laying.staged);
}

export function untouched({ settled }: TableView): boolean {
  return laying.staged.length === settled.length && settled.every(group => laying.staged.some(other => alike(other, group)));
}

export function split(id: number): void {
  const group = laying.staged.find(({ cards }) => cards.includes(id));
  if (group === undefined) throw new Error('that card is not on the table');
  const row = inRow(group.cards);
  const at = row.indexOf(id);
  if (at === 0) return;
  rearrange(laying.staged.flatMap(other => (other === group ? parted(group, [row.slice(0, at), row.slice(at)]) : [other])));
}

export function joinedTo(index: number, id: number): boolean {
  const group = laying.staged[index];
  if (group === undefined || group.cards.includes(id)) return false;
  const cards = [...group.cards, id];
  const pieces = makeMeld(cards) === null ? solve(cards, []) : null;
  if (pieces === null) return false;
  rearrange(laying.staged.flatMap(other => {
    if (other === group) return parted(group, pieces);
    const left = other.cards.filter(held => held !== id);
    return left.length === 0 ? [] : [{ ...other, cards: left }];
  }));
  return true;
}

export function restore({ settled }: TableView): void {
  rearrange(settled.map(({ key, cards, at }) => ({ key, cards: [...cards], at })));
}
