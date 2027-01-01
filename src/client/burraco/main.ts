import { DECK } from '../../game/french.ts';
import { advise } from '../../burraco/advise.ts';
import { makeMeld } from '../../burraco/meld.ts';
import { TARGET } from '../../burraco/score.ts';
import { send } from '../channel.ts';
import { element } from '../dom.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { turnSpread, wireSpread } from '../laying/spread.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { renderBoard } from './board.ts';
import { act, welcomed } from './intents.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { ownTable } from './tables.ts';
import { weight } from './weight.ts';

wireLaid(turnSpread);
wireSpread('#take');
element('take', HTMLButtonElement).addEventListener('click', event => { if (event.detail < 2) send({ type: 'take' }); });
openPage({
  game: 'burraco',
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: false,
  lesson: {
    held: [{ rank: 5, suit: 1 }, { rank: 6, suit: 1 }, { rank: 7, suit: 1 }],
    drawn: { rank: 8, suit: 1 },
    kept: { rank: 4, suit: 0 },
    discard: { rank: 9, suit: 3 },
    captions: ['tocca il mazzo per pescare', 'trascina sul tavolo scale dello stesso seme o carte uguali', 'trascina una carta sugli scarti e il turno è finito'],
  },
  deck: DECK,
  picture,
  weight,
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
