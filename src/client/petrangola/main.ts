import type { Advice, Naming } from '../../game/advice.ts';
import { told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../petrangola/decide.ts';
import type { Play } from '../../petrangola/moves.ts';
import type { TableView } from '../../petrangola/table.ts';
import type { AnyTable } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { element } from '../dom.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { listed } from '../listing.ts';
import { reachedGame } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { keepPicked, renderPicked } from '../picking.ts';
import { weight } from '../scopa/weight.ts';
import { tableOf } from '../tables.ts';
import { renderBoard, wireMonte } from './board.ts';
import { choose, choosing, dropOn, firstChoice, keepWanted, renderChoices, secondChoice } from './choosing.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'trentuno';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

function advised(play: Play, naming: Naming): Advice {
  switch (play.type) {
    case 'keep': return told('tieni le tue carte', []);
    case 'switch': return told('prendi il monte', []);
    case 'knock': return told('bussa', []);
    case 'rest': return told('stai con le tue carte', []);
    case 'barter': return told(`cambia ${listed(play.cards.map(naming))} con ${listed(play.take.map(naming))}`, [...play.cards, ...play.take]);
  }
}

element('first', HTMLButtonElement).addEventListener('click', firstChoice);
element('second', HTMLButtonElement).addEventListener('click', secondChoice);
wireMonte();
openPage({
  game: GAME,
  lengths: { quick: 'un gettone a testa: chi perde una mano è fuori', full: 'si gioca con 3 gettoni a testa' },
  leveled: false,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(choosing, dropOn),
  tap: choose,
  look: table => look(mine(table)),
  arrive,
  rejected: forgetAnswer,
  paint: (view, shown) => {
    const table = mine(shown);
    keepPicked(table.hand, table.phase === 'play');
    keepWanted(table);
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], [], []);
    renderPicked();
    renderChoices(table);
  },
  advise: (table, _, naming) => advised(decide(mine(table)), naming),
  note: (view, table) => note(view, mine(table)),
  situation: (view, table) => situation(view, mine(table)),
  reached: (before, after, view) => reachedGame(mine(before), mine(after), view),
});
