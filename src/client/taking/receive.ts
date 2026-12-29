import { entry } from '../../game/errors.ts';
import type { AnyTable, AnyView } from '../../views.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { face } from '../face.ts';
import { glide } from '../glide.ts';
import { measured } from '../landing.ts';
import { FLIGHT, launch, still } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import type { Look, Page } from '../page.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { SWEEP, sweep } from '../sweep.ts';
import { pileOf } from '../won.ts';
import { changes, dealt, type Taken } from './changes.ts';
import { keepLaid, laying, takeBack } from './laying.ts';
import { type TakingTable, takingIn } from './tables.ts';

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

function stolen(table: TakingTable, seat: number): () => void {
  if (table.game !== 'rubamazzo' || table.take === null || table.take.from === null) return () => undefined;
  const { from } = table.take;
  const { top } = entry(table.players, from, 'player');
  if (top === null) throw new Error('an empty pile was stolen');
  const box = measured(pileOf(from));
  return () => { if (!still()) glide(face(top), box, measured(pileOf(seat)), box.width, SWEEP); };
}

function collecting(old: TakingTable, { cards, seat }: Taken): () => void {
  const leave = sweep(cards, '#lying', seat);
  const steal = stolen(old, seat);
  const first = old.players[seat]?.won === 0;
  return () => {
    leave();
    steal();
    if (first) launch(pileOf(seat), null, SWEEP);
    sound(['meld'], 0);
    hold(SWEEP);
  };
}

export function arriving(look: (table: AnyTable) => Look): Page['arrive'] {
  return (shown: AnyView, last: AnyView | null, continuous: AnyView | null) => {
    const { you } = shown;
    const now = takingIn(shown);
    const old = takingIn(continuous);
    const fresh = dealt(takingIn(last), now);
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
  };
}
