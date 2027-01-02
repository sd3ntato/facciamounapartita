import { decide } from '../../bolognese/decide.ts';
import { ROUNDS } from '../../bolognese/deal.ts';
import { type Play, SPOKEN } from '../../bolognese/moves.ts';
import type { TableView } from '../../bolognese/table.ts';
import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { DECK } from '../../tarocchino/cards.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { wireAnswers } from '../asking.ts';
import { flying, type Landing } from '../betting/flying.ts';
import { renderHand } from '../hand.ts';
import { handingInput, renderHanding, wireHanding } from '../handing.ts';
import { fanOf, measured } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { keepPicked, renderPicked } from '../picking.ts';
import { tableIn } from '../tables.ts';
import { announce } from '../tarocchino/announcing.ts';
import { barring, picture, weight } from '../tarocchino/deck.ts';
import { look } from '../terziglio/look.ts';
import { following, renderBarred } from '../trick/following.ts';
import { arriving } from '../trick/receive.ts';
import { takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { renderAsking } from './asking.ts';
import { renderBoard } from './board.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { bologneseTable, GAME, handing } from './tables.ts';

const POSTE = { one: 'posta', many: 'poste' } as const;
const settling = arriving([], (_, seat) => fanOf(seat));

function rule(shown: AnyTable, id: number): string | null {
  return barring(bologneseTable(shown), id);
}

function received(old: TableView | null, now: TableView | null, { you }: AnyView): Landing[] {
  if (old?.phase !== 'call' || now?.phase !== 'bury' || now.turn !== you) return [];
  const held = old.hand ?? [];
  return (now.hand ?? []).filter(id => !held.includes(id)).map(id => ({ selector: `#hand [data-card="${String(id)}"]`, from: measured('#monte .back') }));
}

function advised(play: Play, { best }: TableView, naming: Naming): Advice {
  switch (play.type) {
    case 'pass': return told(best === null ? 'passa' : 'di’ va bene', []);
    case 'bid': return told(`di’ «${SPOKEN[play.contract]}»`, []);
    case 'bury': return told('scarta le carte segnate', play.cards);
    case 'throw': return throwing(play, naming);
  }
}

wireAnswers();
wireHanding(handing);
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: `si giocano ${String(ROUNDS)} mani` },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...handingInput(handing, following(rule, throwCard)),
  look: table => look(bologneseTable(table), POSTE),
  arrive: (view, before, continuous) => {
    const [old, now] = [tableIn(GAME, continuous), tableIn(GAME, view)];
    const settle = settling(view, before, continuous);
    const fly = flying(received(old, now, view), 'draw');
    forgetAnswer();
    return () => {
      settle();
      fly();
      announce(old, now);
    };
  },
  rejected: () => {
    takeBack();
    forgetAnswer();
  },
  paint: (view, shown) => {
    const table = bologneseTable(shown);
    const own = thrown();
    const { phase, turn, hand } = table;
    keepPicked(hand, phase === 'bury' && turn === view.you);
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(hand ?? [], own === null ? [] : [own], []);
    renderPicked();
    renderBarred(rule, table);
    renderAsking(view, table);
    renderHanding(handing());
  },
  advise: (shown, seat, naming) => advised(decide(bologneseTable(shown), seat), bologneseTable(shown), naming),
  note: (view, table) => note(view, bologneseTable(table)),
  situation: (view, table) => situation(view, bologneseTable(table)),
  reached: (before, after, view) => reachedByHands(bologneseTable(before), bologneseTable(after), view, ''),
});
