import { advise } from '../../scala40/advise.ts';
import { DECK, KING } from '../../game/french.ts';
import { makeMeld } from '../../scala40/combine.ts';
import { LIMIT } from '../../scala40/score.ts';
import { send } from '../channel.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { renderBoard } from './board.ts';
import { act } from './intents.ts';
import { ownTable, ownView } from './laying.ts';
import { look } from './look.ts';
import { reached } from './milestones.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { weight } from './weight.ts';
import { welcomed } from './welcomed.ts';

wireLaid(() => { send({ type: 'take' }); });
openPage({
  game: 'scala40',
  paired: false,
  lengths: { quick: 'si gioca una mano sola', full: `a ${String(LIMIT)} punti si è fuori` },
  leveled: false,
  lesson: {
    held: [{ rank: KING, suit: 0 }, { rank: KING, suit: 1 }, { rank: KING, suit: 2 }],
    drawn: { rank: KING, suit: 3 },
    kept: { rank: 5, suit: 1 },
    discard: { rank: 7, suit: 3 },
    captions: ['tocca il mazzo per pescare', 'trascina sul tavolo tris e scale: la prima volta servono 40 punti', 'trascina una carta sul pozzo e il turno è finito'],
  },
  deck: DECK,
  picture,
  weight,
  ...laidInput(welcomed, act, makeMeld),
  look: shown => look(ownTable(shown)),
  arrive,
  paint: shown => {
    const view = ownView(shown);
    if (view.table === null) throw new Error('there is no table to paint');
    renderBoard(view.table, mine(), view.you !== null);
    renderOutcome(view, view.table);
    renderHand(view.table.hand ?? [], stagedCards(), view.table.taken);
  },
  advise: (shown, seat, naming) => advise({ ...ownTable(shown), draft: laying.staged }, seat, naming),
  note: (view, table) => note(view, ownTable(table)),
  reached: (before, after, view) => reached(ownTable(before), ownTable(after), view),
});
