import { landing } from '../area.ts';
import { alone } from '../carrying.ts';
import { element } from '../dom.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { changed } from '../store.ts';
import { tableOf } from '../tables.ts';
import type { Spot } from '../target.ts';
import { renderBoard } from './board.ts';
import { choose, giveUp, laying, play, playable, settling, takeBack } from './laying.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { weight } from './weight.ts';

const GAME = 'scopa';

function spotAt(x: number, y: number): Spot | null {
  const over = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  if (over === null) return null;
  if (over.dataset.drop === 'hand') return { element: over, target: { kind: 'hand' } };
  return playable() === null ? null : { element: over, target: { kind: 'table', at: landing(x, y) } };
}

element('choice', HTMLElement).addEventListener('click', event => { if (settling()) event.stopPropagation(); }, { capture: true });
element('options', HTMLElement).addEventListener('click', event => {
  const index = [...element('options', HTMLElement).children].findIndex(option => event.target instanceof Node && option.contains(event.target));
  if (index >= 0) choose(index);
});
element('undo', HTMLButtonElement).addEventListener('click', giveUp);

openPage({
  game: GAME,
  paired: true,
  lengths: null,
  picture,
  weight,
  spotAt,
  carried: alone,
  drop: (id, target, from) => {
    if (target.kind === 'hand') changed();
    else play(id, from);
  },
  tap: play,
  look: table => look(tableOf(GAME, table)),
  arrive,
  rejected: takeBack,
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], laying.laid === null ? [] : [laying.laid.card], laying.choice?.card ?? null);
  },
  note: (view, table) => note(view, tableOf(GAME, table)),
  reached: (before, after, view) => reachedByHands(tableOf(GAME, before), tableOf(GAME, after), view),
});
