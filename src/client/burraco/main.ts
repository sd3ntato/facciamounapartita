import { advise } from '../../burraco/advise.ts';
import { makeMeld } from '../../burraco/meld.ts';
import { TARGET } from '../../burraco/score.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { closer, reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { mine } from '../store.ts';
import { renderBoard } from './board.ts';
import { act, welcomed } from './intents.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { turnSpread, wireSpread } from './spread.ts';
import { ownTable } from './tables.ts';
import { weight } from './weight.ts';

wireLaid(turnSpread);
wireSpread();
openPage({
  game: 'burraco',
  paired: true,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  picture,
  weight,
  ...laidInput(welcomed, act, makeMeld),
  look: table => look(ownTable(table)),
  arrive,
  paint: (view, shown) => {
    const table = ownTable(shown);
    renderBoard(table, mine(), view.you);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], stagedCards(), null);
  },
  advise: (shown, seat, naming) => advise({ ...ownTable(shown), draft: laying.staged }, seat, naming),
  note: (view, table) => note(view, ownTable(table)),
  reached: (before, after, view) => reachedByHands(ownTable(before), ownTable(after), view, closer(view, ownTable(after).outcome?.closer ?? null)),
});
