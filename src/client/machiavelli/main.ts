import { DECK, isPlain } from '../../game/french.ts';
import { advise } from '../../machiavelli/advise.ts';
import { makeMeld } from '../../machiavelli/meld.ts';
import { TARGET } from '../../machiavelli/score.ts';
import type { TableView } from '../../machiavelli/table.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireStock } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { changed, mine, shownTable } from '../store.ts';
import { weighing } from '../weighing.ts';
import { joinedTo, restore, split } from './arranging.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { ownTable } from './tables.ts';

function current(): TableView {
  const table = shownTable();
  if (table === null) throw new Error('there is no table to play on');
  return ownTable(table);
}

function lying(id: number): boolean {
  return current().hand?.includes(id) !== true;
}

wireStock();
element('done', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) send({ type: 'done' }); });
element('restore', HTMLButtonElement).addEventListener('click', () => { restore(current()); });

const input = laidInput(() => null, (_, target) => { throw new Error(`nothing goes on a ${target.kind} here`); }, makeMeld);

openPage({
  game: 'machiavelli',
  lengths: { quick: 'si gioca una mano sola', full: `si finisce a ${String(TARGET)} punti, vince chi ne ha meno` },
  leveled: true,
  lesson: null,
  deck: DECK.filter(isPlain),
  picture,
  weight: weighing(() => false),
  ...input,
  drop: (id, target, from) => {
    if (target.kind === 'hand' && lying(id)) {
      changed();
      return false;
    }
    return (target.kind !== 'group' || !joinedTo(target.index, id)) && input.drop(id, target, from);
  },
  tap: (id, from) => {
    if (!lying(id)) input.tap(id, from);
    else if (mine()) split(id);
  },
  look: table => look(ownTable(table)),
  arrive,
  paint: (view, shown) => {
    const table = ownTable(shown);
    renderBoard(table, mine(), view.you);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], stagedCards(), []);
  },
  advise: (shown, seat, naming) => advise({ ...ownTable(shown), draft: laying.staged }, seat, naming),
  note: (view, table) => note(view, ownTable(table)),
  situation: (view, table) => situation(view, ownTable(table)),
  reached: (before, after, view) => reachedByHands(ownTable(before), ownTable(after), view, closer(view, ownTable(after).outcome?.closer ?? null)),
});
