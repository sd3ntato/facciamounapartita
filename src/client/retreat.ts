import type { AnyTable, AnyView } from '../views.ts';
import { back, face } from './face.ts';
import { glide } from './glide.ts';
import { fanOf, measured } from './landing.ts';
import { FLIGHT, launch, still } from './motion.ts';
import { hold } from './pacing.ts';
import { sound } from './sounds.ts';
import { type Step, undone } from './trail.ts';
import { pileOf } from './won.ts';

const ZONES = ['hand', 'area', 'pile', 'trick', 'lying', 'run'] as const;
const STOCK = ['#stock .back', '#stock > *'];
const POTS = '#pots .back';
const PILE = '#pile > :first-child';

type Zone = (typeof ZONES)[number];

interface Seen {
  readonly zone: Zone;
  readonly box: DOMRect;
}

interface Moment {
  readonly table: AnyTable;
  readonly you: number | null;
  readonly past: number;
  readonly seen: ReadonlyMap<number, Seen>;
  readonly boxes: ReadonlyMap<string, DOMRect>;
}

function cardsShown(): Map<number, Seen> {
  return new Map(ZONES.flatMap(zone => [...document.querySelectorAll<HTMLElement>(`#${zone} [data-card]`)].map(shown => [Number(shown.dataset.card), { zone, box: shown.getBoundingClientRect() }] as const)));
}

function boxesShown(seats: number): Map<string, DOMRect> {
  const spots = [...STOCK, POTS, PILE, ...Array.from({ length: seats }, (_, seat) => [fanOf(seat), pileOf(seat)]).flat()];
  return new Map(spots.filter(spot => document.querySelector(spot) !== null).map(spot => [spot, measured(spot)]));
}

function momentOf({ table, you, past, seats }: AnyView): Moment {
  if (table === null || past === null) throw new Error('there is nothing to go back to');
  return { table, you, past, seen: cardsShown(), boxes: boxesShown(seats.length) };
}

function first({ boxes }: Moment, spots: readonly string[]): DOMRect | null {
  return spots.map(spot => boxes.get(spot)).find(box => box !== undefined) ?? null;
}

function piled(table: AnyTable, card: number): boolean {
  return table.game === 'burraco' && table.pile.includes(card);
}

function potsOf(table: AnyTable): number {
  return table.game === 'burraco' ? table.pots : 0;
}

function comeBack(old: Moment, now: Moment, steps: ReadonlyMap<number, Step>): void {
  for (const [card, { zone }] of now.seen) {
    const before = old.seen.get(card);
    if (before?.zone === zone) continue;
    const taker = steps.get(card)?.taker ?? null;
    const away = taker === null ? (zone === 'hand' ? [PILE] : []) : [pileOf(taker), fanOf(taker)];
    const from = before?.box ?? first(old, away);
    if (from !== null) launch(`#${zone} [data-card="${String(card)}"]`, from, 0);
  }
}

function giveBack(item: HTMLElement, box: DOMRect | null, to: DOMRect | null): void {
  if (box !== null && to !== null) glide(item, box, to, box.width, FLIGHT);
}

function goAway(old: Moment, now: Moment, steps: ReadonlyMap<number, Step>): number {
  let returned = 0;
  for (const [card, { zone, box }] of old.seen) {
    if (now.seen.has(card)) continue;
    if (zone !== 'hand') {
      const seat = steps.get(card)?.seat ?? null;
      if (seat !== null && seat !== old.you) giveBack(face(card), box, first(now, [fanOf(seat)]));
    } else if (piled(now.table, card)) giveBack(face(card), box, first(now, [PILE]));
    else if (potsOf(now.table) > potsOf(old.table)) giveBack(back(), box, first(now, [POTS]));
    else {
      giveBack(face(card), box, first(now, STOCK));
      returned += 1;
    }
  }
  return returned;
}

function giveUp(old: Moment, now: Moment, steps: ReadonlyMap<number, Step>): void {
  for (const [card, { seat, taker }] of steps) {
    if (taker === null || seat === old.you || old.seen.has(card) || now.seen.has(card) || piled(now.table, card)) continue;
    giveBack(face(card), first(old, [pileOf(taker), fanOf(taker)]), first(now, [fanOf(seat)]));
  }
}

function redraw(old: Moment, now: Moment, returned: number): void {
  const others = now.table.players.map((_, seat) => seat).filter(seat => seat !== now.you);
  const drawn = Math.max(0, now.table.stock - old.table.stock - returned);
  for (let turn = 0; turn < drawn; turn += 1) {
    const seat = others[turn % others.length];
    if (seat !== undefined) giveBack(back(), first(old, [fanOf(seat)]), first(now, STOCK));
  }
}

export function retreat(before: AnyView, view: AnyView): () => void {
  const old = momentOf(before);
  return () => {
    const now = momentOf(view);
    const steps = undone(now.past);
    sound(['draw'], 0);
    if (still()) return;
    comeBack(old, now, steps);
    redraw(old, now, goAway(old, now, steps));
    giveUp(old, now, steps);
    hold(FLIGHT);
  };
}
