import type { TableView } from '../../scopa/table.ts';
import { takes } from '../../scopa/taking.ts';
import { entry } from '../../game/errors.ts';
import { send } from '../channel.ts';
import { measured } from '../landing.ts';
import { FLIGHT, launch } from '../motion.ts';
import { sound } from '../sounds.ts';
import { changed, mine, shownTable } from '../store.ts';
import { scopaTable } from './tables.ts';

interface Laid {
  readonly card: number;
  readonly take: readonly number[];
}

interface Choice {
  readonly card: number;
  readonly options: readonly (readonly number[])[];
  readonly opened: number;
}

interface Laying {
  laid: Laid | null;
  choice: Choice | null;
}

const SETTLING = 450;

export const laying: Laying = { laid: null, choice: null };

export function takeBack(): void {
  laying.laid = null;
  laying.choice = null;
}

export function keepLaid(table: TableView | null, you: number | null): void {
  const card = laying.laid?.card ?? laying.choice?.card ?? null;
  const waiting = card !== null && table?.phase === 'play' && table.turn === you && table.hand?.includes(card) === true;
  if (!waiting) takeBack();
}

export function playable(): TableView | null {
  const shown = shownTable();
  if (shown === null || !mine() || laying.laid !== null) return null;
  const table = scopaTable(shown);
  return table.phase === 'play' ? table : null;
}

function lay(card: number, take: readonly number[], from: DOMRect): void {
  laying.choice = null;
  laying.laid = { card, take };
  changed();
  launch(`#lying [data-card="${String(card)}"]`, from, 0);
  sound(['discard'], FLIGHT);
  send({ type: 'lay', card, take });
}

function beneath(from: DOMRect): number | null {
  const under = document.elementsFromPoint(from.left + from.width / 2, from.top + from.height / 2);
  const card = under.map(found => found.closest<HTMLElement>('#lying .card')).find(found => found !== null);
  return card === undefined ? null : Number(card.dataset.card);
}

export function play(card: number, from: DOMRect): void {
  const table = playable();
  if (table === null) {
    changed();
    return;
  }
  const options = takes(table.lying, card, table.game);
  const under = beneath(from);
  const aimed = options.filter(option => under !== null && option.includes(under));
  const [only, ...others] = aimed.length === 1 ? aimed : options;
  if (others.length === 0) {
    lay(card, only ?? [], from);
    return;
  }
  laying.choice = { card, options, opened: performance.now() };
  changed();
}

export function settling(): boolean {
  return laying.choice !== null && performance.now() - laying.choice.opened < SETTLING;
}

export function choose(index: number): void {
  const { choice } = laying;
  if (choice === null) throw new Error('there is nothing to choose');
  lay(choice.card, entry(choice.options, index, 'option'), measured(`#hand [data-card="${String(choice.card)}"]`));
}

export function giveUp(): void {
  laying.choice = null;
  changed();
}
