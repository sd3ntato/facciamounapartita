import type { AsinoName } from '../../asino/cards.ts';
import type { TableView } from '../../asino/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { flying, type Landing } from '../betting/flying.ts';
import { middle } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { back } from '../face.ts';
import { glide } from '../glide.ts';
import { fanOf, measured } from '../landing.ts';
import { still } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { store } from '../store.ts';
import { tableIn } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 1100;
const LEAVING = 500;

function boxesOf(selector: string): DOMRect[] {
  return [...document.querySelectorAll(selector)].map(shown => shown.getBoundingClientRect());
}

function pulled(old: TableView, now: TableView, you: number | null): (() => void) | null {
  const { pull } = now;
  if (pull === null || old.pulls === now.pulls) return null;
  const { seat, from, at, pair } = pull;
  const gone = old.hand?.find(id => now.hand?.includes(id) !== true);
  const start = seat === you ? measured(`#offered [data-at="${String(at)}"]`) : from === you ? measured(`#hand [data-card="${String(gone)}"]`) : measured(fanOf(from));
  const landings: Landing[] = [];
  if (pair !== null) {
    const mate = seat === you ? measured(`#hand [data-card="${String(pair[0])}"]`) : measured(fanOf(seat));
    landings.push({ selector: '#pair>:nth-child(1)', from: mate }, { selector: '#pair>:nth-child(2)', from: start });
  } else if (seat === you) {
    const fresh = now.hand?.find(id => old.hand?.includes(id) !== true);
    landings.push({ selector: `#hand [data-card="${String(fresh)}"]`, from: start });
  } else landings.push({ selector: fanOf(seat), from: start });
  return flying(landings, pair === null ? 'draw' : 'meld');
}

function cleared(old: TableView, now: TableView, you: number | null): (() => void) | null {
  if (old.phase !== 'pairing' && old.phase !== 'shown') return null;
  if (now.phase !== 'play' && now.phase !== 'over') return null;
  const boxes = old.phase === 'shown' ? boxesOf('#pair>*') : [...boxesOf('#hand .picked'), ...now.players.flatMap((_, seat) => (seat === you ? [] : [measured(fanOf(seat)), measured(fanOf(seat))]))];
  return () => {
    if (still()) return;
    const to = measured('#stock');
    for (const box of boxes) glide(back(), box, middle(to, box), box.width, LEAVING);
    sound(['discard'], LEAVING);
    hold(LEAVING);
  };
}

export function arriving(game: AsinoName): (shown: AnyView, last: AnyView | null, continuous: AnyView | null) => () => void {
  return (shown, last, continuous) => {
    const { you } = shown;
    const now = tableIn(game, shown);
    const old = tableIn(game, continuous);
    const before = tableIn(game, last);
    forgetAnswer();
    if (now === null) return () => undefined;
    const fresh = before?.phase !== 'pairing' && now.phase === 'pairing';
    if (fresh) store.arranged = null;
    const steps = old === null || fresh || old.outcome !== null ? [] : [cleared(old, now, you), pulled(old, now, you)];
    return () => {
      if (fresh) deal(now, you, [], DEAL, waiting());
      for (const step of steps) step?.();
      if (continuous !== null) sound(closing(look, old, now, you), waiting());
    };
  };
}
