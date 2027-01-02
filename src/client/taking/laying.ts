import { entry } from '../../game/errors.ts';
import type { Play } from '../../rubamazzo/moves.ts';
import type { AnyTable } from '../../views.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { dismissible } from '../dismissing.ts';
import { throwInput } from '../dropping.ts';
import { measured } from '../landing.ts';
import { FLIGHT, launch } from '../motion.ts';
import type { Page } from '../page.ts';
import { sound } from '../sounds.ts';
import { changed, mine, shownTable } from '../store.ts';
import { type TakingTable, takingTable } from './tables.ts';

export type Plays = (table: AnyTable, card: number) => readonly Play[];

interface Choice {
  readonly card: number;
  readonly options: readonly Play[];
  readonly opened: number;
}

interface Laying {
  laid: Play | null;
  choice: Choice | null;
}

const SETTLING = 450;

export const laying: Laying = { laid: null, choice: null };

export function takeBack(): void {
  laying.laid = null;
  laying.choice = null;
}

export function keepLaid(table: TakingTable | null, you: number | null): void {
  const card = laying.laid?.card ?? laying.choice?.card ?? null;
  const waiting = card !== null && table?.phase === 'play' && table.turn === you && table.hand?.includes(card) === true;
  if (!waiting) takeBack();
}

export function playable(): AnyTable | null {
  const shown = shownTable();
  if (shown === null || !mine() || laying.laid !== null) return null;
  return takingTable(shown).phase === 'play' ? shown : null;
}

function lay(play: Play, from: DOMRect): void {
  laying.choice = null;
  laying.laid = play;
  changed();
  launch(`#lying [data-card="${String(play.card)}"]`, from, 0);
  sound(['discard'], FLIGHT);
  send(play);
}

function aimedAt(play: Play, under: readonly Element[]): boolean {
  const near = (selector: string): HTMLElement | null => under.map(found => found.closest<HTMLElement>(selector)).find(found => found !== null) ?? null;
  if (play.type === 'steal') return near('.heap')?.dataset.won === String(play.from);
  const card = near('#lying .card')?.dataset.card;
  return card !== undefined && play.take.includes(Number(card));
}

function layCard(plays: Plays, card: number, from: DOMRect): void {
  const table = playable();
  if (table === null) {
    changed();
    return;
  }
  const options = plays(table, card);
  const under = document.elementsFromPoint(from.left + from.width / 2, from.top + from.height / 2);
  const aimed = options.filter(option => aimedAt(option, under));
  const [only, ...others] = aimed.length === 1 ? aimed : options;
  if (only === undefined) throw new Error('every card can be played');
  if (others.length === 0) {
    lay(only, from);
    return;
  }
  laying.choice = { card, options, opened: performance.now() };
  changed();
}

function settling(): boolean {
  return laying.choice !== null && performance.now() - laying.choice.opened < SETTLING;
}

function choose(index: number): void {
  const { choice } = laying;
  if (choice === null) throw new Error('there is nothing to choose');
  lay(entry(choice.options, index, 'option'), measured(`#hand [data-card="${String(choice.card)}"]`));
}

function giveUp(): void {
  laying.choice = null;
  changed();
}

export function layInput(plays: Plays): Pick<Page, 'spotAt' | 'drop' | 'tap' | 'kept'> {
  const options = element('options', HTMLElement);
  element('choice', HTMLElement).addEventListener('click', event => { if (settling()) event.stopPropagation(); }, { capture: true });
  options.addEventListener('click', event => {
    const index = [...options.children].findIndex(option => event.target instanceof Node && option.contains(event.target));
    if (index >= 0) choose(index);
  });
  element('undo', HTMLButtonElement).addEventListener('click', giveUp);
  dismissible(() => laying.choice !== null && !settling(), '#choice', giveUp);
  return throwInput(() => playable() !== null, (card, from) => { layCard(plays, card, from); });
}
