import { throwing, told } from '../../game/advice.ts';
import { card, DECK, duty, playable } from '../../tarocchino/cards.ts';
import { decide } from '../../tarocchino/decide.ts';
import { BURIED } from '../../tarocchino/moves.ts';
import { TARGET } from '../../tarocchino/score.ts';
import type { TableView } from '../../tarocchino/table.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { element } from '../dom.ts';
import { back } from '../face.ts';
import { renderHand } from '../hand.ts';
import { handingInput, renderHanding, wireHanding } from '../handing.ts';
import { fanOf } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { graded } from '../ordering.ts';
import { keepPicked, renderPicked } from '../picking.ts';
import { renew } from '../renewing.ts';
import { seatStatus } from '../seat.ts';
import { tableIn } from '../tables.ts';
import { renderPlayed } from '../trick/board.ts';
import { following, renderBarred } from '../trick/following.ts';
import { note as playing } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import { takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';
import { GAME, handing, tarocchinoTable } from './tables.ts';

const settling = arriving([], (_, seat) => fanOf(seat));

function rule(shown: AnyTable, id: number): string | null {
  const { hand, phase, trick } = tarocchinoTable(shown);
  const owed = duty(hand ?? [], trick);
  return phase !== 'play' || owed === null || playable(hand ?? [], trick).includes(id) ? null : `devi ${owed}`;
}

function noteOf(view: AnyView, table: TableView): string {
  const { phase, turn, hand, trick } = table;
  if (phase === 'bury') return turn === view.you ? `dai tu: scarta ${String(BURIED)} carte` : `${seatStatus(view, turn)} scarta ${String(BURIED)} carte`;
  return playing(view, table, duty(hand ?? [], trick)?.replace('rispondere', 'rispondi').replace('giocare', 'gioca') ?? 'gioca una carta');
}

wireHanding(handing);
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: true,
  lesson: null,
  deck: DECK,
  picture: id => ({ src: `/tarocchino-bolognese/${card(id).file}.webp`, alt: card(id).name }),
  weight: (id, order) => graded(card(id).suit, card(id).strength, order),
  ...handingInput(handing, following(rule, throwCard)),
  look: table => look(tarocchinoTable(table)),
  arrive: (view, before, continuous) => {
    const settle = settling(view, before, continuous);
    forgetAnswer();
    return () => {
      settle();
      announce(tableIn(GAME, continuous), tableIn(GAME, view));
    };
  },
  rejected: () => {
    takeBack();
    forgetAnswer();
  },
  paint: (view, shown) => {
    const table = tarocchinoTable(shown);
    const own = thrown();
    const { phase, turn, hand } = table;
    keepPicked(hand, phase === 'bury' && turn === view.you);
    renderPlayed(view, table);
    renew(element('stock', HTMLElement), [back()]);
    renderOutcome(view, table);
    renderHand(hand ?? [], own === null ? [] : [own], []);
    renderPicked();
    renderBarred(rule, table);
    renderHanding(handing());
  },
  advise: (shown, seat, naming) => {
    const play = decide(tarocchinoTable(shown), seat);
    return play.type === 'bury' ? told('scarta le carte segnate', play.cards) : throwing(play, naming);
  },
  note: (view, table) => noteOf(view, tarocchinoTable(table)),
  situation: (view, table) => situation(view, tarocchinoTable(table)),
  reached: (before, after, view) => reachedByHands(tarocchinoTable(before), tarocchinoTable(after), view, ''),
});
