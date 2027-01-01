import { allowed, duty } from '../../bestia/play.ts';
import { decide } from '../../bestia/decide.ts';
import type { Play } from '../../bestia/moves.ts';
import { ROUNDS } from '../../bestia/stakes.ts';
import type { TableView } from '../../bestia/table.ts';
import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { answer, forgetAnswer } from '../answering.ts';
import { choice, renderAnswers, wireAnswers } from '../asking.ts';
import { weight } from '../briscola/weight.ts';
import { throwInput } from '../dropping.ts';
import { renderHand } from '../hand.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { tableOf } from '../tables.ts';
import { following, renderBarred } from '../trick/following.ts';
import { canThrow, takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { arrive } from './receive.ts';
import { situation } from './situation.ts';

const GAME = 'bestia';

function rule(shown: AnyTable, id: number): string | null {
  const { hand, trick, trump } = tableOf(GAME, shown);
  const owing = { hand: hand ?? [], trick, trump };
  return allowed(owing).includes(id) ? null : duty(owing);
}

function advised(play: Play, naming: Naming): Advice {
  switch (play.type) {
    case 'enter': return told('gioca', []);
    case 'pass': return told('passa', []);
    case 'change': return told('cambia le carte e gioca', []);
    case 'throw': return throwing(play, naming);
  }
}

function renderAsked({ you }: AnyView, { phase, turn }: TableView): void {
  const own = turn === you;
  const pass = choice('passo', () => { answer({ type: 'pass' }); });
  if (own && phase === 'speak') renderAnswers('giochi?', [pass, choice('gioco', () => { answer({ type: 'enter' }); })]);
  else if (own && phase === 'offer') renderAnswers('tre carte nuove, e giochi?', [pass, choice('cambio', () => { answer({ type: 'change' }); })]);
  else renderAnswers('', []);
}

wireAnswers();
openPage({
  game: GAME,
  lengths: { quick: 'si gioca un giro solo: quattro mani', full: `si giocano ${String(ROUNDS)} giri da quattro mani` },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...throwInput(canThrow, following(rule, throwCard)),
  look: table => look(tableOf(GAME, table)),
  arrive,
  rejected: () => {
    takeBack();
    forgetAnswer();
  },
  paint: (view, shown) => {
    const table = tableOf(GAME, shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], []);
    renderBarred(rule, table);
    renderAsked(view, table);
  },
  advise: (table, _, naming) => advised(decide(tableOf(GAME, table)), naming),
  note: (view, table) => note(view, tableOf(GAME, table)),
  situation: (view, table) => situation(view, tableOf(GAME, table)),
  reached: (before, after, view) => reachedByHands(tableOf(GAME, before), tableOf(GAME, after), view, ''),
});
