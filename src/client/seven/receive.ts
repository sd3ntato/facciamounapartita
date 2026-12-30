import { entry } from '../../game/errors.ts';
import { untouched } from '../../seven/deal.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { flying, type Landing, spotOf, staked } from '../betting/flying.ts';
import { middle, pour, type Pouring, purse } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { tableIn } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 500;

function seenOf({ players, hand }: TableView, seat: number, you: number | null): readonly number[] {
  return seat === you ? hand ?? [] : entry(players, seat, 'player').open;
}

function turned(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ covered }, seat) => {
    const hidden = seat === you ? seenOf(old, seat, you).length === 0 : entry(old.players, seat, 'player').covered > covered;
    const place = seat === you ? '#hand' : spotOf(seat);
    return seenOf(now, seat, you).filter(id => !seenOf(old, seat, you).includes(id)).map((id, at): Landing => {
      const from = !hidden || at > 0 ? measured('#stock .back') : seat === you ? measured('#hand .back') : handOf(seat);
      return { selector: `${place} [data-card="${String(id)}"]`, from };
    });
  });
}

function stakesOf({ players }: TableView): number[] {
  return players.map(({ stake }) => stake);
}

function paid(old: TableView, now: TableView): Pouring[] {
  const bank = purse(now.dealer);
  return now.players.flatMap(({ standing, stake }, seat): Pouring[] => {
    const before = entry(old.players, seat, 'player');
    if (stake === 0 || before.standing === 'bust' || (now.result === null && standing !== 'bust')) return [];
    const from = measured(`${spotOf(seat)} .chips`);
    const change = now.result?.changes[seat] ?? -stake;
    if (change < 0) return [{ amount: stake, from, to: bank }];
    return [{ amount: stake, from, to: purse(seat) }, { amount: change, from: middle(bank, from), to: purse(seat) }];
  });
}

function coveredNow(table: TableView, you: number | null): string[][] {
  return handsOf(table, you).map((hand, seat) => (seat === you && hand.length === 0 && table.players[seat]?.covered === 1 ? ['#hand .back'] : hand));
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn('sette-e-mezzo', shown);
  const old = tableIn('sette-e-mezzo', continuous);
  const before = tableIn('sette-e-mezzo', last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const begun = before?.outcome !== null && untouched(now);
  const fresh = begun || (old !== null && old.deal !== now.deal);
  const going = old !== null && !fresh && old.outcome === null && now.outcome === null ? old : null;
  const pays = going === null ? [] : paid(going, now);
  const flights = going === null ? [] : [flying(staked(stakesOf(going), stakesOf(now)), 'chip'), flying(turned(going, now, you), 'draw')];
  if (fresh) store.arranged = null;
  return () => {
    if (fresh) dealTo(coveredNow(now, you), [], DEAL, waiting());
    for (const fly of flights) fly();
    pour(pays);
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
