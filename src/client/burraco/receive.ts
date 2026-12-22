import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { deal } from '../dealing.ts';
import { measured } from '../landing.ts';
import { adoptLaid } from '../laying/adopting.ts';
import { cues } from '../laying/cues.ts';
import { landings } from '../laying/departing.ts';
import { departures } from '../laying/departure.ts';
import { FLIGHT, launch } from '../motion.ts';
import { waiting } from '../pacing.ts';
import { store } from '../store.ts';
import { dealt } from './dealt.ts';
import { foldSpread, spreadOpen } from './spread.ts';
import { ownView } from './tables.ts';

const DEAL = 1500;
const STAGGER = 30;

function received(old: TableView, now: TableView, you: number | null): string[] {
  const seat = old.turn;
  if (seat === you) return now.hand?.filter(id => old.hand?.includes(id) === false).map(id => `#hand [data-card="${String(id)}"]`) ?? [];
  const cards = now.players[seat]?.cards ?? 0;
  const fresh = now.pots < old.pots ? cards : Math.max(cards - (old.players[seat]?.cards ?? 0), 0);
  return Array.from({ length: fresh }, (_, index) => `.seats [data-seat="${String(seat)}"] .back:nth-child(${String(cards - fresh + index + 1)})`);
}

function receiving(old: TableView, now: TableView, you: number | null): () => void {
  const reached = now.pots < old.pots;
  const into = received(old, now, you);
  const lying = old.pile.map(id => measured(spreadOpen() ? `#spread [data-card="${String(id)}"]` : '#pile > :first-child'));
  const spot = measured(reached ? '#pots .back' : '#stock .back');
  const taken = !reached && now.stock === old.stock;
  return () => {
    const wait = reached ? waiting() + FLIGHT : 0;
    into.forEach((selector, index) => { launch(selector, taken ? lying[index] ?? null : spot, wait + index * STAGGER); });
  };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const view = ownView(shown);
  const before = continuous === null ? null : ownView(continuous);
  const { table, you } = view;
  const old = before?.table ?? null;
  const fresh = dealt(last === null ? null : ownView(last).table, table);
  const receive = old === null || table === null || old.outcome !== null ? null : receiving(old, table, you);
  if (fresh || (old !== null && table !== null && table.pots < old.pots && old.turn === you)) store.arranged = null;
  const drew = old?.phase === 'draw' && table?.phase === 'play' && old.turn === you;
  const gained = table?.hand?.filter(id => old?.hand?.includes(id) === false) ?? [];
  if (drew && gained.length === 1) store.drawn = { card: gained[0] ?? null, moved: false };
  else if (table?.turn !== you) store.drawn = null;
  const after = landings(departures(before, view), cues(before, view));
  adoptLaid(view);
  if (fresh || drew || table?.outcome !== null) foldSpread();
  return () => {
    if (fresh && table !== null) deal(table, you, table.pile.map(id => `#pile [data-card="${String(id)}"]`), DEAL, 0);
    receive?.();
    after();
  };
}
