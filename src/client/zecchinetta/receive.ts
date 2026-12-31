import { entry } from '../../game/errors.ts';
import type { TableView } from '../../zecchinetta/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { flying, type Landing } from '../betting/flying.ts';
import { pour, type Pouring, purse } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { tableIn } from '../tables.ts';
import { look } from './look.ts';

function chipsOn(card: number): string {
  return `.lane[data-key="${String(card)}"] .chips`;
}

function staked(old: TableView, now: TableView): Landing[] {
  return now.lanes.flatMap(({ card, bets }) => {
    const before = old.lanes.find(lane => lane.card === card);
    return bets.flatMap((chips, seat): Landing[] => (chips > (before?.bets[seat] ?? 0) ? [{ selector: chipsOn(card), from: purse(seat) }] : []));
  });
}

function turned(old: TableView, now: TableView): Landing[] {
  if (old.drawn === now.drawn) return [];
  const from = measured('#stock .back');
  if (now.event === 'opened') return [{ selector: '.lane:last-child .card', from }];
  return [{ selector: now.bank !== old.bank ? '#bank .card' : '#turned .card', from }];
}

function paid(old: TableView, now: TableView): Pouring[] {
  return old.lanes.flatMap(({ card, fate, bets }, at): Pouring[] => {
    const after = entry(now.lanes, at, 'lane').fate;
    if (fate !== 'open' || (after === 'open' && now.result === null) || bets.every(chips => chips === 0)) return [];
    const from = measured(chipsOn(card));
    return bets.flatMap((chips, seat): Pouring[] => (chips === 0 ? [] : [{ amount: after === 'paid' ? 2 * chips : chips, from, to: purse(after === 'lost' ? now.dealer : seat) }]));
  });
}

export function arrive(shown: AnyView, _: AnyView | null, continuous: AnyView | null): () => void {
  const now = tableIn('zecchinetta', shown);
  const old = tableIn('zecchinetta', continuous);
  forgetAnswer();
  if (now === null) return () => undefined;
  const going = old?.deal === now.deal && old.outcome === null && now.outcome === null ? old : null;
  const flights = going === null ? [] : [flying(staked(going, now), 'chip'), flying(turned(going, now), 'draw')];
  const pays = going === null ? [] : paid(going, now);
  const dealing = old !== null && going === null && now.outcome === null ? measured('#stock') : null;
  return () => {
    if (dealing !== null) flying([{ selector: '.lane:nth-child(1) .card', from: dealing }, { selector: '.lane:nth-child(2) .card', from: dealing }], 'draw')();
    for (const fly of flights) fly();
    pour(pays);
    if (continuous !== null) sound(closing(look, old, now, shown.you), waiting());
  };
}
