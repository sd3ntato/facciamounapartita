import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../briscola/decide.ts';
import { throwing } from '../../game/advice.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { fanOf } from '../landing.ts';
import { openPage } from '../opening.ts';
import { tableOf } from '../tables.ts';
import { note } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import { canThrow, takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { weight } from './weight.ts';

const GAME = 'briscola';

openPage({
  game: GAME,
  lengths: null,
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(canThrow, throwCard),
  look: table => look(tableOf(GAME, table)),
  arrive: arriving(['#stock .turned'], (_, seat) => fanOf(seat)),
  rejected: takeBack,
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], []);
  },
  advise: (table, seat, naming) => throwing(decide(tableOf(GAME, table), seat), naming),
  note: (view, table) => note(view, tableOf(GAME, table), 'gioca una carta'),
  situation: (view, table) => situation(view, tableOf(GAME, table)),
  reached: (before, after, view) => reachedGame(tableOf(GAME, before), tableOf(GAME, after), view),
});
