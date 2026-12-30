import { untouched } from '../../dubito/deal.ts';
import { loserOf } from '../../dubito/play.ts';
import type { TableView } from '../../dubito/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { middle } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { back } from '../face.ts';
import { glide } from '../glide.ts';
import { fanOf, measured } from '../landing.ts';
import { FLIGHT, launchAll, still } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { store } from '../store.ts';
import { viewOf } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 1100;
const TAKING = 600;
const LAID = '#claimed>:first-child';

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf('dubito', view).table;
}

function laid(old: TableView, now: TableView, you: number | null): (() => void) | null {
  const { claim } = now;
  if (claim === null || (old.claim?.seat === claim.seat && old.claim.rank === claim.rank)) return null;
  const before = old.claim === null ? null : measured(LAID);
  const gone = claim.seat === you ? (old.hand ?? []).filter(id => now.hand?.includes(id) === false).map(id => measured(`#hand [data-card="${String(id)}"]`)) : [];
  const fan = claim.seat === you ? null : measured(fanOf(claim.seat));
  return () => {
    const start = waiting();
    launchAll([
      ...before === null ? [] : [{ selector: '#stock .back', from: before, delay: start }],
      ...Array.from({ length: claim.count }, (_, at) => ({ selector: `#claimed>:nth-child(${String(at + 1)})`, from: gone[at] ?? fan, delay: start })),
    ]);
    sound(['discard'], start + FLIGHT);
    hold(start + FLIGHT);
  };
}

function taken(old: TableView, now: TableView, you: number | null): (() => void) | null {
  const loser = loserOf(old);
  if (loser === null || now.phase !== 'play') return null;
  const boxes = [...document.querySelectorAll('#stock .back:not(.none), #claimed>*')].map(shown => shown.getBoundingClientRect());
  return () => {
    if (still()) return;
    const to = loser === you ? measured('#hand') : measured(`.seat[data-seat="${String(loser)}"] .fan`);
    for (const box of boxes) glide(back(), box, middle(to, box), box.width, TAKING);
    sound(['draw'], TAKING);
    hold(TAKING);
  };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn(shown);
  const old = tableIn(continuous);
  const before = tableIn(last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = before?.outcome !== null && untouched({ ...now, pile: now.stock });
  if (fresh) store.arranged = null;
  const going = old === null || fresh || old.outcome !== null ? null : old;
  const steps = going === null ? [] : [taken(going, now, you), laid(going, now, you)];
  return () => {
    if (fresh) deal(now, you, [], DEAL, waiting());
    for (const step of steps) step?.();
    if (going?.doubt === null && now.doubt !== null) sound(['meld'], waiting());
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
