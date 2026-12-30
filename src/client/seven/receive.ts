import { entry } from '../../game/errors.ts';
import { untouched } from '../../seven/deal.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { middle, pour, type Pouring, purse } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { measured } from '../landing.ts';
import { FLIGHT, launch } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import type { Cue } from '../cue.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { viewOf } from '../tables.ts';
import { look } from './look.ts';

const DEAL = 500;

interface Landing {
  readonly selector: string;
  readonly from: DOMRect;
  readonly cue: Cue;
}

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf('sette-e-mezzo', view).table;
}

function spotOf(seat: number): string {
  return `.spot[data-key="${String(seat)}"]`;
}

function seenOf({ players, hand }: TableView, seat: number, you: number | null): readonly number[] {
  return seat === you ? hand ?? [] : entry(players, seat, 'player').open;
}

function turned(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.players.flatMap(({ covered }, seat) => {
    const hidden = seat === you ? seenOf(old, seat, you).length === 0 : entry(old.players, seat, 'player').covered > covered;
    const place = seat === you ? '#hand' : spotOf(seat);
    return seenOf(now, seat, you).filter(id => !seenOf(old, seat, you).includes(id)).map((id, at): Landing => {
      const from = !hidden || at > 0 ? measured('#stock .back') : seat === you ? measured('#hand .back') : handOf(seat);
      return { selector: `${place} [data-card="${String(id)}"]`, from, cue: 'draw' };
    });
  });
}

function staked(old: TableView, now: TableView): Landing[] {
  return now.players.flatMap(({ stake }, seat): Landing[] => (stake > entry(old.players, seat, 'player').stake ? [{ selector: `${spotOf(seat)} .chips`, from: purse(seat), cue: 'chip' }] : []));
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

function fly(landings: readonly Landing[]): void {
  const [first] = landings;
  if (first === undefined) return;
  const start = waiting();
  for (const { selector, from } of landings) launch(selector, from, start);
  sound([first.cue], start + FLIGHT);
  hold(start + FLIGHT);
}

function coveredNow(table: TableView, you: number | null): string[][] {
  return handsOf(table, you).map((hand, seat) => (seat === you && hand.length === 0 && table.players[seat]?.covered === 1 ? ['#hand .back'] : hand));
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn(shown);
  const old = tableIn(continuous);
  const before = tableIn(last);
  forgetAnswer();
  if (now === null) return () => undefined;
  const begun = before?.outcome !== null && untouched(now);
  const fresh = begun || (old !== null && old.deal !== now.deal);
  const going = old !== null && !fresh && old.outcome === null && now.outcome === null ? old : null;
  const pays = going === null ? [] : paid(going, now);
  const flights = going === null ? [] : [staked(going, now), turned(going, now, you)];
  if (fresh) store.arranged = null;
  return () => {
    if (fresh) dealTo(coveredNow(now, you), [], DEAL, waiting());
    for (const landings of flights) fly(landings);
    pour(pays);
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
