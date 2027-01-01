import type { TableView } from '../../scala40/table.ts';
import type { Advice, Naming } from '../../game/advice.ts';
import { DECK } from '../../game/french.ts';
import { makeMeld } from '../../scala40/combine.ts';
import { LIMIT } from '../../scala40/score.ts';
import { send } from '../channel.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { laidInput, wireLaid } from '../laying/input.ts';
import { laying, stagedCards } from '../laying/laying.ts';
import { openPage } from '../opening.ts';
import type { Page } from '../page.ts';
import { mine } from '../store.ts';
import { renderBoard } from './board.ts';
import { act } from './intents.ts';
import { owing, ownTable, ownView } from './laying.ts';
import { look } from './look.ts';
import { reached } from './milestones.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';
import { weight } from './weight.ts';
import { welcomed } from './welcomed.ts';

interface Variant {
  readonly game: TableView['game'];
  readonly lesson: Page['lesson'];
  readonly advise: (table: TableView, seat: number, naming: Naming) => Advice;
}

export function openLaid({ game, lesson, advise }: Variant): void {
  wireLaid(() => { send({ type: 'take' }); });
  openPage({
    game,
    lengths: { quick: 'si gioca una mano sola', full: `a ${String(LIMIT)} punti si è fuori` },
    leveled: false,
    lesson,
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
      renderHand(view.table.hand ?? [], stagedCards(), game === 'scala40' ? owing(view.table) : []);
    },
    advise: (shown, seat, naming) => advise({ ...ownTable(shown), draft: laying.staged }, seat, naming),
    note: (view, table) => note(view, ownTable(table)),
    situation: (view, table) => situation(view, ownTable(table)),
    reached: (before, after, view) => reached(ownTable(before), ownTable(after), view),
  });
}
