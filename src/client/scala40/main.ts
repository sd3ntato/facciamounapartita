import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { alone } from '../carrying.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { renderBoard } from './board.ts';
import { drop } from './intents.ts';
import { ownTable, ownView, stagedCards } from './laying.ts';
import { look } from './look.ts';
import { reached } from './milestones.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive, rejected } from './receive.ts';
import { wireSlide } from './slide.ts';
import { spotAt } from './spots.ts';
import { weight } from './weight.ts';

element('stock', HTMLButtonElement).addEventListener('click', () => { send({ type: 'draw' }); });
element('pile', HTMLButtonElement).addEventListener('click', () => { send({ type: 'take' }); });
wireSlide();
openPage({
  game: 'scala40',
  paired: false,
  lengths: null,
  picture,
  weight,
  spotAt,
  carried: alone,
  drop,
  tap: id => { drop(id, { kind: 'hand' }); },
  look: shown => look(ownTable(shown)),
  arrive,
  rejected,
  paint: shown => {
    const view = ownView(shown);
    if (view.table === null) throw new Error('there is no table to paint');
    renderBoard(view.table, mine(), view.you !== null);
    renderOutcome(view, view.table);
    renderHand(view.table.hand ?? [], stagedCards(), view.table.taken);
  },
  note: (view, table) => note(view, ownTable(table)),
  reached: (before, after, view) => reached(ownTable(before), ownTable(after), view),
});
