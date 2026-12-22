import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { tableOf } from '../tables.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { canThrow, takeBack, throwCard, thrown } from './throwing.ts';
import { weight } from './weight.ts';

const GAME = 'briscola';

openPage({
  game: GAME,
  paired: true,
  lengths: null,
  picture,
  weight,
  ...throwInput(canThrow, throwCard),
  look: table => look(tableOf(GAME, table)),
  arrive,
  rejected: takeBack,
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], null);
  },
  note: (view, table) => note(view, tableOf(GAME, table)),
  reached: (before, after, view) => reachedGame(tableOf(GAME, before), tableOf(GAME, after), view),
});
