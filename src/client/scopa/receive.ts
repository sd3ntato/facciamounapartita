import type { Take } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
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
import { keepLaid, laying, takeBack } from './laying.ts';

const DEAL = 900;
const REDEAL = 500;

function lyingCard(id: number): string {
  return `#lying [data-card="${String(id)}"]`;
}

function throwing(seat: number, card: number, you: number | null): () => void {
  if (laying.laid?.card === card) return () => undefined;
  const from = seat === you ? measured(`#hand [data-card="${String(card)}"]`) : handOf(seat);
  return () => {
    const wait = waiting();
    launch(lyingCard(card), from, wait);
    sound(['discard'], wait + FLIGHT);
    hold(wait + FLIGHT);
  };
}

function collecting(old: TableView, { cards, seat }: Take): () => void {
  const leave = sweep(cards, '#lying', seat);
  const first = entry(old.players, seat, 'player').won === 0;
  return () => {
    leave();
    if (first) launch(pileOf(seat), null, SWEEP);
    sound(['meld'], 0);
    hold(SWEEP);
  };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { table: now, you } = viewOf('scopa', shown);
  const old = continuous === null ? null : viewOf('scopa', continuous).table;
  const fresh = dealt(last === null ? null : viewOf('scopa', last).table, now);
  const { laid, taken, redealt } = changes(old, now);
  const collect = old === null || taken === null ? null : collecting(old, taken);
  const fly = laid === null ? null : throwing(laid.seat, laid.card, you);
  if (fresh || redealt) store.arranged = null;
  if (continuous === null) takeBack();
  else keepLaid(now, you);
  return () => {
    if (fresh && now !== null) deal(now, you, now.lying.map(lyingCard), DEAL, 0);
    collect?.();
    fly?.();
    if (redealt && now !== null) deal(now, you, [], REDEAL, waiting());
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
