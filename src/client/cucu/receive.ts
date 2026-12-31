import { untouched } from '../../cucu/deal.ts';
import type { TableView } from '../../cucu/table.ts';
import { nextAlive } from '../../game/alive.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { flying, type Landing, spotOf } from '../betting/flying.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { fanOf, measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { tableIn } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 500;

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
  return now.players.flatMap(({ open }, seat): Landing[] => (open === null || seat === you || entry(old.players, seat, 'player').open !== null ? [] : [{ selector: `${spotOf(seat)} .card`, from: measured(fanOf(seat)) }]));
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn('cucu', shown);
  const old = tableIn('cucu', continuous);
  const before = tableIn('cucu', last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = (before?.outcome !== null && untouched(now)) || (old !== null && old.deal !== now.deal);
  const going = old === null || fresh || now.outcome !== null ? null : old;
  const [moves, opens] = going === null ? [[], []] : [moved(going, now, you), opened(going, now, you)];
  return () => {
    if (fresh) dealTo(handsOf(now, you), [], DEAL, waiting());
    flying(now.result === null ? moves : moves.filter(({ selector }) => selector.startsWith('#hand')), 'draw')();
    flying(opens, 'discard')();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
