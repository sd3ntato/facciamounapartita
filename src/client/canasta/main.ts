import { advise } from '../../canasta/advise.ts';
import { makeMeld } from '../../canasta/meld.ts';
import { TARGET } from '../../canasta/score.ts';
import { DECK, isWild } from '../../game/french.ts';
import { send } from '../channel.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { weighing } from '../weighing.ts';
import { renderBoard } from './board.ts';
import { act, welcomed } from './intents.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { ownTable } from './tables.ts';

wireLaid(() => { send({ type: 'take' }); });
openPage({
  game: 'canasta',
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: false,
  lesson: null,
  deck: DECK,
  picture,
  weight: weighing(isWild),
  ...laidInput(welcomed, act, makeMeld),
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
