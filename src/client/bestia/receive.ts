import { ANTE } from '../../bestia/stakes.ts';
import type { TableView } from '../../bestia/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { middle, pour, type Pouring, purse } from '../betting/pouring.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { fanOf, measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { viewOf } from '../tables.ts';
import { dealt } from '../trick/changes.ts';
import { arriving } from '../trick/receive.ts';

const CHANGE = 400;
const POT = '#pot .chips';

const settling = arriving(['#stock .turned'], (_, seat) => fanOf(seat));

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf('bestia', view).table;
}

function paid(old: TableView | null, now: TableView | null, pot: DOMRect | null): Pouring[] {
  if (old?.result !== null || now === null || now.result === null || pot === null) return [];
  return now.result.changes.flatMap((change, seat): Pouring[] => {
    if (change === 0) return [];
    const own = purse(seat);
    return [change > 0 ? { amount: change, from: pot, to: own } : { amount: -change, from: middle(own, pot), to: pot }];
  });
}

function changer(old: TableView | null, now: TableView | null): number | null {
  if (now === null || old?.phase !== 'offer') return null;
  const seat = now.players.findIndex(({ changed }, at) => changed && old.players[at]?.changed === false);
  return seat < 0 ? null : seat;
}

function antes(last: TableView | null, now: TableView): number[] {
  return now.players.map(({ chips }, seat) => (chips > 0 ? ANTE : Math.min(ANTE, last?.players[seat]?.chips ?? ANTE)));
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const now = tableIn(shown);
  const old = tableIn(continuous);
  const settle = settling(shown, last, continuous);
  const pays = paid(old, now, old === null || old.pot === 0 ? null : measured(POT));
  const seat = changer(old, now);
  const before = tableIn(last);
  const opens = now !== null && dealt(before, now);
  forgetAnswer();
  return () => {
    if (now !== null && seat !== null) dealTo(handsOf(now, shown.you).map((hand, at) => (at === seat ? hand : [])), [], CHANGE, waiting());
    settle();
    pour(pays);
    if (!opens || now.pot === 0) return;
    const pot = measured(POT);
    pour(antes(before, now).flatMap((amount, at): Pouring[] => (amount === 0 ? [] : [{ amount, from: middle(purse(at), pot), to: pot }])));
  };
}
