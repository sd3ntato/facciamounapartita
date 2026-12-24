import type { Thrown } from '../../game/trick.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { handOf } from '../source.ts';
import { FLIGHT, launch } from '../motion.ts';
import type { Page } from '../page.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { store } from '../store.ts';
import { SWEEP, sweep } from '../sweep.ts';
import { pileOf } from '../won.ts';
import { changes, dealt } from './changes.ts';
import { type TrickTable, trickTable, turnOf } from './tables.ts';
import { keepThrown, thrown as sent } from './throwing.ts';

type PlaceOf = (table: TrickTable, seat: number) => string;

const DEAL = 900;
const STAGGER = 120;

function sourceOf({ seat, card }: Thrown, you: number | null): DOMRect {
  return seat === you ? measured(`#hand [data-card="${String(card)}"]`) : handOf(seat);
}

function throwing(cards: readonly Thrown[], you: number | null): () => void {
  const flying = cards.filter(({ card }) => card !== sent());
  const sources = flying.map(one => sourceOf(one, you));
  return () => {
    const wait = waiting();
    flying.forEach(({ card }, index) => { launch(`#trick [data-card="${String(card)}"]`, entry(sources, index, 'card source'), wait); });
    if (flying.length === 0) return;
    sound(['discard'], wait + FLIGHT);
    hold(wait + FLIGHT);
  };
}

function collecting(old: TrickTable, now: TrickTable, taker: number, drawn: readonly number[], you: number | null, placeOf: PlaceOf): () => void {
  const leave = sweep(old.trick.map(({ card }) => card), '#trick', taker);
  const stock = drawn.length === 0 ? null : measured('#stock .back');
  const own = now.hand?.find(id => old.hand?.includes(id) === false);
  const first = old.players[taker]?.tricks === 0;
  const places = drawn.map(seat => (seat === you ? `#hand [data-card="${String(own)}"]` : placeOf(now, seat)));
  return () => {
    leave();
    if (first) launch(pileOf(taker), null, SWEEP);
    sound(['meld'], 0);
    places.forEach((place, turn) => {
      const delay = SWEEP + turn * STAGGER;
      launch(place, stock, delay);
      sound(['draw'], delay);
    });
    hold(SWEEP + (drawn.length === 0 ? 0 : (drawn.length - 1) * STAGGER + FLIGHT));
  };
}

function tableIn(view: AnyView | null): TrickTable | null {
  return view === null || view.table === null ? null : trickTable(view.table);
}

export function arriving(turned: readonly string[], placeOf: PlaceOf): Page['arrive'] {
  return (shown, last, continuous) => {
    const { you } = shown;
    const now = tableIn(shown);
    const old = tableIn(continuous);
    const fresh = dealt(tableIn(last), now);
    const { thrown, taker, drawn } = changes(old, now);
    const fly = throwing(thrown, you);
    const collect = old === null || now === null || taker === null ? null : collecting(old, now, taker, drawn, you, placeOf);
    if (fresh) store.arranged = null;
    keepThrown(now, you);
    return () => {
      if (fresh && now !== null) deal(now, you, turned, DEAL, 0);
      collect?.();
      fly();
      if (continuous !== null) sound(closing(turnOf, old, now, you), waiting());
    };
  };
}
