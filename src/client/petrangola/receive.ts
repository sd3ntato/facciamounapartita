import { entry } from '../../game/errors.ts';
import { untouched } from '../../petrangola/deal.ts';
import type { TableView } from '../../petrangola/table.ts';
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

const DEAL = 700;

function placeOf(seat: number, id: number, you: number | null): string {
  return seat === you ? `#hand [data-card="${String(id)}"]` : fanOf(seat);
}

function monteOf(id: number): string {
  return `#monte [data-card="${String(id)}"]`;
}

function moved(old: TableView, now: TableView, you: number | null): Landing[] {
  const { barter } = now;
  if (barter === null || old.plays === now.plays) return [];
  const { seat, cards, take } = barter;
  return cards.flatMap((given, at) => {
    const taken = entry(take, at, 'card');
    return [{ selector: monteOf(given), from: measured(placeOf(seat, given, you)) }, { selector: placeOf(seat, taken, you), from: measured(monteOf(taken)) }];
  }).filter(({ selector }, at, all) => all.findIndex(other => other.selector === selector) === at);
}

function opened(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ open }, seat): Landing[] => (open.length === 0 || seat === you || entry(old.players, seat, 'player').open.length > 0 ? [] : [{ selector: `${spotOf(seat)} .card`, from: measured(fanOf(seat)) }]));
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn('trentuno', shown);
  const old = tableIn('trentuno', continuous);
  const before = tableIn('trentuno', last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = (before?.outcome !== null && untouched(now)) || (old !== null && old.deal !== now.deal);
  const going = old === null || fresh || now.outcome !== null ? null : old;
  const [moves, opens] = going === null ? [[], []] : [moved(going, now, you), opened(going, now, you)];
  const knocking = going?.knocker === null && now.knocker !== null;
  const kept = now.result === null ? moves : moves.filter(({ selector }) => !selector.startsWith('.seats'));
  return () => {
    if (fresh) dealTo(handsOf(now, you), [], DEAL, waiting());
    flying(kept, 'draw')();
    if (knocking) sound(['wood'], waiting());
    flying(opens, 'discard')();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
