import { DECK, isJoker } from '../../game/french.ts';
import { advise } from '../../pinnacola/advise.ts';
import { makeMeld } from '../../pinnacola/meld.ts';
import { targetOf } from '../../pinnacola/score.ts';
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
import { weighing } from '../weighing.ts';
import { renderBoard } from './board.ts';
import { act, welcomed } from './intents.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { ownTable } from './tables.ts';

wireLaid(turnSpread);
wireSpread('#fan');
element('fan', HTMLElement).addEventListener('click', event => {
  const chosen = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-card]') : null;
  if (chosen !== null && mine()) send({ type: 'take', card: Number(chosen.dataset.card) });
});
openPage({
  game: 'pinnacola',
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(targetOf(4))} punti a coppie, a ${String(targetOf(2))} in due` },
  leveled: false,
  lesson: null,
  deck: DECK,
  picture,
  weight: weighing(isJoker),
  ...laidInput(welcomed, act, makeMeld),
  look: table => look(ownTable(table)),
  arrive,
  paint: (view, shown) => {
    const table = ownTable(shown);
    renderBoard(table, mine(), view.you);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], stagedCards(), table.must);
  },
  advise: (shown, seat, naming) => advise({ ...ownTable(shown), draft: laying.staged }, seat, naming),
  note: (view, table) => note(view, ownTable(table)),
  reached: (before, after, view) => reachedByHands(ownTable(before), ownTable(after), view, closer(view, ownTable(after).outcome?.closer ?? null)),
});
