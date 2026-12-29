import type { View } from '../../views.ts';
import type { Cue } from '../cue.ts';
import { launch } from '../motion.ts';
import { store } from '../store.ts';
import { adoptLaid } from './adopting.ts';
import { cues } from './cues.ts';
import { landings } from './departing.ts';
import { departures } from './departure.ts';
import type { LaidTable } from './laying.ts';

const STAGGER = 30;

export interface Handed extends LaidTable {
  readonly outcome: object | null;
  readonly players: readonly { readonly cards: number }[];
}

export interface Arrival {
  readonly fresh: boolean;
  readonly renewed: boolean;
  readonly heard: readonly Cue[];
}

function gainedBy(old: Handed, now: Handed): number[] {
  return now.hand?.filter(id => old.hand?.includes(id) === false) ?? [];
}

export function received(old: Handed, now: Handed, you: number | null, whole: boolean): string[] {
  const seat = old.turn;
  if (seat === you) return gainedBy(old, now).map(id => `#hand [data-card="${String(id)}"]`);
  const cards = now.players[seat]?.cards ?? 0;
  const fresh = whole ? cards : Math.max(cards - (old.players[seat]?.cards ?? 0), 0);
  return Array.from({ length: fresh }, (_, index) => `.seats [data-seat="${String(seat)}"] .back:nth-child(${String(cards - fresh + index + 1)})`);
}

export function handOver(into: readonly string[], from: (index: number) => DOMRect | null, delay: number): void {
  into.forEach((selector, index) => { launch(selector, from(index), delay + index * STAGGER); });
}

export function settleIn(before: View<Handed> | null, view: View<Handed>, { fresh, renewed, heard }: Arrival): () => void {
  const { table, you } = view;
  const old = before?.table ?? null;
  if (fresh || renewed) store.arranged = null;
  const drew = old !== null && table !== null && old.turn === you && old.outcome === null;
  const gained = drew ? gainedBy(old, table) : [];
  if (gained.length === 1) store.drawn = { card: gained[0] ?? null, moved: false };
  else if (table?.turn !== you || gained.length > 1) store.drawn = null;
  const after = landings(departures(before, view), [...cues(before, view), ...heard]);
  adoptLaid(view, before !== null);
  return after;
}
