import { entry } from '../../game/errors.ts';
import { extendMeld, type Meld } from '../../burraco/meld.ts';
import type { Play } from '../../burraco/moves.ts';
import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import type { AnyTable } from '../../views.ts';
import { send } from '../channel.ts';
import { measured } from '../landing.ts';
import { changed, mine, shownTable, store } from '../store.ts';
import { tableOf } from '../tables.ts';
import type { Target } from '../target.ts';

interface Laying {
  chosen: readonly number[];
  sent: ReadonlyMap<number, DOMRect>;
  asked: boolean;
}

const NOTHING: ReadonlyMap<number, DOMRect> = new Map();

export const laying: Laying = { chosen: [], sent: NOTHING, asked: false };

export function ownTable(table: AnyTable): TableView {
  return tableOf('burraco', table);
}

export function ownMelds(table: TableView): readonly Meld[] {
  const you = store.view?.you ?? null;
  return you === null ? [] : entry(table.sides, sideOf(you), 'side').melds;
}

export function carried(id: number): readonly number[] {
  return laying.chosen.includes(id) ? laying.chosen : [id];
}

export function held(): readonly number[] {
  return store.lifted.length > 0 ? store.lifted : laying.chosen;
}

export function playable(phase: 'draw' | 'play'): boolean {
  const table = shownTable();
  return table !== null && mine() && table.phase === phase && !laying.asked;
}

export function welcoming(meld: Meld, ids: readonly number[]): boolean {
  return ids.length > 0 && playable('play') && extendMeld(meld, ids) !== null;
}

export function choose(id: number): void {
  laying.chosen = laying.chosen.includes(id) ? laying.chosen.filter(other => other !== id) : [...laying.chosen, id];
  changed();
}

export function answered(): void {
  laying.sent = NOTHING;
  laying.asked = false;
}

export function keepChosen(table: TableView | null): void {
  answered();
  laying.chosen = laying.chosen.filter(id => table?.hand?.includes(id) === true);
}

export function ask(move: Play): void {
  if (laying.asked) return;
  laying.asked = mine();
  send(move);
  changed();
}

function play(move: Play, ids: readonly number[], from: DOMRect | null): void {
  if (laying.asked) {
    changed();
    return;
  }
  if (playable('play')) laying.sent = new Map(ids.map(id => [id, from ?? measured(`#hand [data-card="${String(id)}"]`)]));
  ask(move);
}

export function aim(ids: readonly number[], target: Target, from: DOMRect | null): void {
  const [first, ...others] = ids;
  if (first === undefined || target.kind === 'hand') {
    changed();
    return;
  }
  if (target.kind === 'pile') {
    if (others.length === 0) play({ type: 'discard', card: first }, ids, from);
    else {
      store.notice = { text: 'si scarta una carta sola', lasting: false };
      changed();
    }
    return;
  }
  play(target.kind === 'meld' ? { type: 'attach', meld: target.index, cards: ids } : { type: 'lay', cards: ids }, ids, from);
}
