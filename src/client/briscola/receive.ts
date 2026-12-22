import type { Thrown } from '../../briscola/state.ts';
import type { TableView } from '../../briscola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { fanOf, measured } from '../landing.ts';
import { handOf } from '../source.ts';
import { FLIGHT, launch } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { store } from '../store.ts';
import { SWEEP, sweep } from '../sweep.ts';
import { viewOf } from '../tables.ts';
import { pileOf } from '../won.ts';
import { changes, dealt } from './changes.ts';
import { look } from './look.ts';
import { keepThrown, thrown as sent } from './throwing.ts';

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

function collecting(old: TableView, now: TableView, taker: number, drawn: readonly number[], you: number | null): () => void {
  const leave = sweep(old.trick.map(({ card }) => card), '#trick', taker);
  const stock = drawn.length === 0 ? null : measured('#stock .back');
  const own = now.hand?.find(id => old.hand?.includes(id) === false);
  const first = old.players[taker]?.tricks === 0;
  return () => {
    leave();
    if (first) launch(pileOf(taker), null, SWEEP);
    sound(['meld'], 0);
    drawn.forEach((seat, turn) => {
      const delay = SWEEP + turn * STAGGER;
      launch(seat === you ? `#hand [data-card="${String(own)}"]` : fanOf(seat), stock, delay);
      sound(['draw'], delay);
    });
    hold(SWEEP + (drawn.length === 0 ? 0 : (drawn.length - 1) * STAGGER + FLIGHT));
  };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { table: now, you } = viewOf('briscola', shown);
  const old = continuous === null ? null : viewOf('briscola', continuous).table;
  const fresh = dealt(last === null ? null : viewOf('briscola', last).table, now);
  const { thrown, taker, drawn } = changes(old, now);
  const fly = throwing(thrown, you);
  const collect = old === null || now === null || taker === null ? null : collecting(old, now, taker, drawn, you);
  if (fresh) store.arranged = null;
  keepThrown(now, you);
  return () => {
    if (fresh && now !== null) deal(now, you, ['#stock .turned'], DEAL, 0);
    collect?.();
    fly();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
