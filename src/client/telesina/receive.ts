import { entry } from '../../game/errors.ts';
import { untouched } from '../../telesina/deal.ts';
import type { TableView } from '../../telesina/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { betsOf, flying, type Landing, spotOf, staked } from '../betting/flying.ts';
import { pour, type Pouring, purse } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { tableIn } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 700;
const STREET = 400;

function cardOf(id: number): string {
  return `[data-card="${String(id)}"]`;
}

function placeOf(seat: number, you: number | null): string {
  return seat === you ? '#hand' : spotOf(seat);
}

function shared(old: TableView | null, now: TableView, you: number | null): string[][] {
  const covered = old === null ? handsOf(now, you).map((hand, seat) => (seat === you ? hand.slice(0, 1) : hand)) : [];
  return now.players.map(({ open }, seat) => {
    const before = old === null ? [] : entry(old.players, seat, 'player').open;
    return [...covered[seat] ?? [], ...open.filter(id => !before.includes(id)).map(id => `${placeOf(seat, you)} ${cardOf(id)}`)];
  });
}

function uncovered(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ covered, open }, seat) => {
    const [id] = open;
    return seat === you || id === undefined || covered === entry(old.players, seat, 'player').covered ? [] : [{ selector: `${spotOf(seat)} ${cardOf(id)}`, from: handOf(seat) }];
  });
}

function poured(old: TableView, now: TableView): Pouring[] {
  if (now.phase === 'gather' && old.phase === 'bet') return old.players.flatMap(({ bet }, seat) => (bet === 0 ? [] : [{ amount: bet, from: measured(`${spotOf(seat)} .chips`), to: measured('#pot') }]));
  return old.pot > 0 && now.pot === 0 && old.award !== null ? [{ amount: old.pot, from: measured('#pot .chips'), to: purse(old.award.seat) }] : [];
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn('telesina', shown);
  const old = tableIn('telesina', continuous);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = tableIn('telesina', last)?.outcome !== null && untouched(now);
  const going = old?.outcome === null && old.round === now.round ? old : null;
  const pays = going === null ? [] : poured(going, now);
  const bets = going === null ? null : flying(staked(betsOf(going.players), betsOf(now.players)), 'chip');
  const reveal = going === null ? null : flying(uncovered(going, now, you), 'discard');
  const street = going !== null && now.stock < going.stock ? going : null;
  if (fresh || street !== null) store.arranged = null;
  return () => {
    if (fresh || street !== null) dealTo(shared(fresh ? null : street, now, you), [], fresh ? DEAL : STREET, waiting());
    bets?.();
    pour(pays);
    reveal?.();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
