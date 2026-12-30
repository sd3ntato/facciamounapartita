import { nextAlive, untouched } from '../../cucu/deal.ts';
import type { TableView } from '../../cucu/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { fanOf, measured } from '../landing.ts';
import { FLIGHT, type Launch, launchAll } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { viewOf } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 500;

type Landing = Omit<Launch, 'delay'>;

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf('cucu', view).table;
}

function placeOf(seat: number, you: number | null): string {
  return seat === you ? '#hand .card' : fanOf(seat);
}

function moved(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ said }, seat): Landing[] => {
    if (said === entry(old.players, seat, 'player').said) return [];
    if (said === 'draws') return [{ selector: placeOf(seat, you), from: measured('#stock .back') }];
    if (said !== 'swaps') return [];
    const [one, other] = [placeOf(seat, you), placeOf(nextAlive(old, seat), you)];
    return [{ selector: one, from: measured(other) }, { selector: other, from: measured(one) }];
  });
}

function opened(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ open }, seat): Landing[] => (open === null || seat === you || entry(old.players, seat, 'player').open !== null ? [] : [{ selector: `.spot[data-key="${String(seat)}"] .card`, from: measured(fanOf(seat)) }]));
}

function fly(landings: readonly Landing[], cue: 'draw' | 'discard'): void {
  if (landings.length === 0) return;
  const start = waiting();
  launchAll(landings.map(landing => ({ ...landing, delay: start })));
  sound([cue], start + FLIGHT);
  hold(start + FLIGHT);
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn(shown);
  const old = tableIn(continuous);
  const before = tableIn(last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = (before?.outcome !== null && untouched(now)) || (old !== null && old.deal !== now.deal);
  const going = old === null || fresh || now.outcome !== null ? null : old;
  const [moves, opens] = going === null ? [[], []] : [moved(going, now, you), opened(going, now, you)];
  return () => {
    if (fresh) dealTo(handsOf(now, you), [], DEAL, waiting());
    fly(now.result === null ? moves : moves.filter(({ selector }) => selector.startsWith('#hand')), 'draw');
    fly(opens, 'discard');
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
