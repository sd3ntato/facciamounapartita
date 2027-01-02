import { type Advice, type Naming, throwing, told } from '../../game/advice.ts';
import { type Bound, bound } from '../../belote/cards.ts';
import { decide } from '../../belote/decide.ts';
import type { Play } from '../../belote/moves.ts';
import { TARGET } from '../../belote/score.ts';
import type { TableView } from '../../belote/table.ts';
import { PLAIN_DECK, suitName } from '../../game/french.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { wireAnswers } from '../asking.ts';
import { flying, type Landing } from '../betting/flying.ts';
import { throwInput } from '../dropping.ts';
import { picture } from '../french.ts';
import { renderHand } from '../hand.ts';
import { fanOf, measured } from '../landing.ts';
import { reachedByHands } from '../milestones.ts';
import { openPage } from '../opening.ts';
import { weight } from '../scala40/weight.ts';
import { seatStatus } from '../seat.ts';
import { tableIn, tableOf } from '../tables.ts';
import { following, renderBarred } from '../trick/following.ts';
import { note as playing } from '../trick/note.ts';
import { arriving } from '../trick/receive.ts';
import { canThrow, takeBack, throwCard, thrown } from '../trick/throwing.ts';
import { announce } from './announcing.ts';
import { renderAsking } from './asking.ts';
import { renderBoard } from './board.ts';
import { look } from './look.ts';
import { renderOutcome } from './outcome.ts';
import { situation } from './situation.ts';

const GAME = 'belote';
const settling = arriving(['#stock .card'], (_, seat) => fanOf(seat));

function mine(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

function boundIn({ hand, trick, trump, turn, players, phase }: TableView): Bound {
  return phase !== 'play' || hand === null || trump === null ? { cards: [], duty: null } : bound({ hand, trick, trump, seat: turn, seats: players.length });
}

function rule(shown: AnyTable, id: number): string | null {
  const { cards, duty } = boundIn(mine(shown));
  return duty === null || cards.includes(id) ? null : `devi ${duty}`;
}

function received(old: TableView | null, now: TableView | null, { you }: AnyView): Landing[] {
  if (old?.phase !== 'accept' || now?.phase !== 'play') return [];
  const [stock, turned] = [measured('#stock .back'), measured('#stock .card')];
  const others = now.players.flatMap((_, seat) => (seat === you ? [] : [{ selector: fanOf(seat), from: seat === now.bidder ? turned : stock }]));
  const own = (now.hand ?? []).filter(id => old.hand?.includes(id) === false);
  return [...others, ...own.map(id => ({ selector: `#hand [data-card="${String(id)}"]`, from: id === now.turned ? turned : stock }))];
}

function advised(play: Play, naming: Naming): Advice {
  switch (play.type) {
    case 'pass': return told('passa', []);
    case 'accept': return told(`prendi, briscola ${suitName(play.suit)}`, []);
    case 'throw': return throwing(play, naming);
  }
}

function noteOf(view: AnyView, table: TableView): string {
  const { phase, turn } = table;
  if (phase === 'passed') return 'passano tutti, si ridanno le carte';
  if (phase === 'accept') return turn === view.you ? 'tocca a te: prendi o passa' : `${seatStatus(view, turn)} sceglie`;
  return playing(view, table, boundIn(table).duty?.replace('rispondere', 'rispondi').replace('salire', 'sali').replace('giocare', 'gioca') ?? 'gioca una carta');
}

wireAnswers();
openPage({
  game: GAME,
  lengths: { quick: 'si gioca una mano sola', full: `si arriva a ${String(TARGET)} punti` },
  leveled: true,
  lesson: null,
  deck: PLAIN_DECK,
  picture,
  weight,
  ...throwInput(canThrow, following(rule, throwCard)),
  look: table => look(mine(table)),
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
    const table = mine(shown);
    const own = thrown();
    renderBoard(view, table);
    renderOutcome(view, table);
    renderHand(table.hand ?? [], own === null ? [] : [own], []);
    renderBarred(rule, table);
    renderAsking(view, table);
  },
  advise: (shown, seat, naming) => advised(decide(mine(shown), seat), naming),
  note: (view, table) => noteOf(view, mine(table)),
  situation: (view, table) => situation(view, mine(table)),
  reached: (before, after, view) => reachedByHands(mine(before), mine(after), view, ''),
});
