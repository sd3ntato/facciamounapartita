import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { DECK } from '../../game/neapolitan.ts';
import { decide } from '../../terziglio/decide.ts';
import type { Play } from '../../terziglio/moves.ts';
import type { TableView } from '../../terziglio/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { wireAnswers } from '../asking.ts';
import { flying, type Landing } from '../betting/flying.ts';
import { renderHand } from '../hand.ts';
import { handingInput, renderHanding, wireHanding } from '../handing.ts';
import { fanOf, measured } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { picture } from '../neapolitan.ts';
import { openPage } from '../opening.ts';
import { keepPicked, renderPicked } from '../picking.ts';
import { handOf } from '../source.ts';
import { tableIn } from '../tables.ts';
import { barring } from '../tressette/following.ts';
import { weight } from '../tressette/weight.ts';
import { following, renderBarred } from '../trick/following.ts';
import { arriving } from '../trick/receive.ts';
import { takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderAsking } from './asking.ts';
import { renderBoard } from './board.ts';
import { look, POINTS } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { GAME, handing, terziglioTable } from './tables.ts';

const settling = arriving([], (_, seat) => fanOf(seat));

function rule(shown: AnyTable, id: number): string | null {
  const table = terziglioTable(shown);
  return table.phase === 'play' ? barring(table, id) : null;
}

const throwIt = following(rule, throwCard);

function received(old: TableView | null, now: TableView | null, { you }: AnyView): Landing[] {
  if (old === null || now === null || old.hand === null || now.hand === null || (now.phase !== 'repay' && now.phase !== 'monte' && now.phase !== 'bury')) return [];
  const held = old.hand;
  const giver = now.phase === 'repay' ? now.asked?.holder ?? null : now.phase === 'bury' ? null : now.best?.seat ?? null;
  return now.hand.filter(id => !held.includes(id)).map(id => ({ selector: `#hand [data-card="${String(id)}"]`, from: giver === null || giver === you ? measured(`#monte [data-card="${String(id)}"]`) : handOf(giver) }));
}

function advised(play: Play, naming: Naming): Advice {
  switch (play.type) {
    case 'pass': return told('passa', []);
    case 'bid': return told(`di’ ${play.contract}`, []);
    case 'ask': return told(`chiedi ${naming(play.card)}`, []);
    case 'repay': return told('ridai la carta segnata', [play.card]);
    case 'bury': return told('scarta le carte segnate', play.cards);
    case 'throw': return throwing(play, naming);
  }
}

wireAnswers();
wireHanding(handing);
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: 'si giocano due giri: sei mani, due da mazziere a testa' },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture,
  weight,
  ...handingInput(handing, throwIt),
  look: table => look(terziglioTable(table), POINTS),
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
    const table = terziglioTable(shown);
    const own = thrown();
    const { phase, turn, hand } = table;
    keepPicked(hand, turn === view.you && (phase === 'repay' || phase === 'bury'));
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(hand ?? [], own === null ? [] : [own], []);
    renderPicked();
    renderBarred(rule, table);
    renderAsking(view, table);
    renderHanding(handing());
  },
  advise: (shown, seat, naming) => advised(decide(terziglioTable(shown), seat), naming),
  note: (view, table) => note(view, terziglioTable(table)),
  situation: (view, table) => situation(view, terziglioTable(table)),
  reached: (before, after, view) => reachedByHands(terziglioTable(before), terziglioTable(after), view, ''),
});
