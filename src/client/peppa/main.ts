import { throwing, told } from '../../game/advice.ts';
import { PLAIN_DECK } from '../../game/french.ts';
import { playable } from '../../peppa/cards.ts';
import { decide } from '../../peppa/decide.ts';
import { ledIn, mustFollow } from '../../peppa/play.ts';
import { TARGET } from '../../peppa/score.ts';
import type { TableView } from '../../peppa/table.ts';
import type { AnyTable } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { element } from '../dom.ts';
import { back } from '../face.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { handingInput, renderHanding, wireHanding } from '../handing.ts';
import { fanOf } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { keepPicked, renderPicked } from '../picking.ts';
import { renew } from '../renewing.ts';
import { weight } from '../scala40/weight.ts';
import { tableOf } from '../tables.ts';
import { renderPlayed } from '../trick/board.ts';
import { following, renderBarred } from '../trick/following.ts';
import { arriving } from '../trick/receive.ts';
import { takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { giving } from './giving.ts';
import { look } from './look.ts';
import { note } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';

const GAME = 'peppa-tencia';

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

function rule(shown: AnyTable, id: number): string | null {
  const { hand, phase, trick } = mine(shown);
  return phase !== 'play' || playable(hand ?? [], ledIn(trick)).includes(id) ? null : mustFollow(hand ?? [], trick);
}

const throwIt = following(rule, throwCard);
const settling = arriving([], (_, seat) => fanOf(seat));

wireHanding(giving);
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: `a ${String(TARGET)} punti si finisce, vince chi ne ha meno` },
  leveled: true,
  lesson: null,
  deck: PLAIN_DECK,
  picture,
  weight,
  ...handingInput(giving, throwIt),
  look: table => look(mine(table)),
  arrive: (view, before, continuous) => {
    forgetAnswer();
    return settling(view, before, continuous);
  },
  rejected: () => {
    takeBack();
    forgetAnswer();
  },
  paint: (view, shown) => {
    const table = mine(shown);
    const own = thrown();
    const { phase, given, received, hand } = table;
    keepPicked(hand, phase === 'give' && given.length === 0);
    renderPlayed(view, table);
    renew(element('stock', HTMLElement), [back()]);
    renderOutcome(view, table);
    renderHand(hand ?? [], own === null ? [] : [own], []);
    renderPicked();
    renderBarred(rule, table);
    renderHanding(giving());
    const fresh = phase === 'play' && table.players.every(({ tricks }) => tricks === 0);
    for (const held of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) {
      const id = Number(held.dataset.card);
      held.classList.toggle('passed', phase === 'give' ? given.includes(id) : fresh && received.includes(id));
    }
  },
  advise: (shown, seat, naming) => {
    const play = decide(mine(shown), seat);
    return play.type === 'give' ? told('passa le carte segnate', play.cards) : throwing(play, naming);
  },
  note: (view, table) => note(view, mine(table)),
  situation: (view, table) => situation(view, mine(table)),
  reached: (before, after, view) => reachedByHands(mine(before), mine(after), view, ''),
});
