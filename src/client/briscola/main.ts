import { landing } from '../area.ts';
import { alone } from '../carrying.ts';
import { renderHand } from '../hand.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import type { Spot } from '../target.ts';
import { changed } from '../store.ts';
import { tableOf } from '../tables.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { reached } from './milestones.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { canThrow, takeBack, throwCard, thrown } from './throwing.ts';
import { weight } from './weight.ts';

const GAME = 'briscola';

function spotAt(x: number, y: number): Spot | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  if (element === null) return null;
  if (element.dataset.drop === 'hand') return { element, target: { kind: 'hand' } };
  return canThrow() ? { element, target: { kind: 'table', at: landing(x, y) } } : null;
}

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
    else throwCard(id, from);
  },
  tap: throwCard,
  look: table => look(tableOf(GAME, table)),
  arrive,
  rejected: takeBack,
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], null);
  },
  note: (view, table) => note(view, tableOf(GAME, table)),
  reached: (before, after, view) => reached(tableOf(GAME, before), tableOf(GAME, after), view),
});
