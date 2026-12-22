import { TARGET } from '../../burraco/score.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import type { Target } from '../target.ts';
import { landing } from '../area.ts';
import { renderBoard } from './board.ts';
import { aim, answered, carried, choose, laying, ownTable, playable } from './laying.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { spotAt } from './spots.ts';
import { weight } from './weight.ts';

function targetOf(event: MouseEvent): Target {
  const meld = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-drop="meld"]') : null;
  return meld === null ? { kind: 'table', at: landing(event.clientX, event.clientY) } : { kind: 'meld', index: Number(meld.dataset.index) };
}

element('stock', HTMLButtonElement).addEventListener('click', event => {
  event.stopPropagation();
  send({ type: 'draw' });
});
element('pile', HTMLButtonElement).addEventListener('click', event => {
  event.stopPropagation();
  if (playable('draw')) send({ type: 'take' });
  else aim(laying.chosen, { kind: 'pile' }, null);
});
element('melds', HTMLElement).addEventListener('click', event => { if (laying.chosen.length > 0) aim(laying.chosen, targetOf(event), null); });

openPage({
  game: 'burraco',
  paired: true,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  picture,
  weight,
  spotAt,
  carried,
  drop: (id, target, from) => { aim(carried(id), target, from); },
  tap: choose,
  look: table => look(ownTable(table)),
  arrive,
  rejected: answered,
  paint: (view, shown) => {
    const table = ownTable(shown);
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], [...laying.sent.keys()], null);
    for (const card of document.querySelectorAll<HTMLElement>('#hand .card')) card.classList.toggle('chosen', laying.chosen.includes(Number(card.dataset.card)));
  },
  note: (view, table) => note(view, ownTable(table)),
  reached: (before, after, view) => reachedByHands(ownTable(before), ownTable(after), view),
});
