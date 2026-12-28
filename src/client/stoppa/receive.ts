import { entry } from '../../game/errors.ts';
import { potOf } from '../../stoppa/stakes.ts';
import type { Award } from '../../stoppa/state.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { closing } from '../closing.ts';
import { dealTo, handsOf } from '../dealing.ts';
import { glide } from '../glide.ts';
import { measured } from '../landing.ts';
import { FLIGHT, launch, still } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { handOf } from '../source.ts';
import { store } from '../store.ts';
import { chips } from '../betting/chips.ts';
import { look } from './look.ts';
import { keepStarted, started, takeBack } from './starting.ts';
import { stoppaIn } from './tables.ts';

const DEAL = 700;
const PAYING = 600;

interface Landing {
  readonly selector: string;
  readonly from: DOMRect;
}

function cardOf(id: number): string {
  return `[data-card="${String(id)}"]`;
}

function spotOf(seat: number): string {
  return `.spot[data-key="${String(seat)}"]`;
}

function purse(seat: number): DOMRect {
  return measured(`.seat[data-seat="${String(seat)}"] .tag`);
}

function flying(landings: readonly Landing[], cue: 'discard' | 'chip'): () => void {
  return () => {
    if (landings.length === 0) return;
    const wait = waiting();
    for (const { selector, from } of landings) launch(selector, from, wait);
    sound([cue], wait + FLIGHT);
    hold(wait + FLIGHT);
  };
}

function bets(old: TableView, now: TableView): Landing[] {
  return now.players.flatMap(({ bet }, seat) => (bet > entry(old.players, seat, 'player').bet ? [{ selector: `${spotOf(seat)} .chips`, from: purse(seat) }] : []));
}

function settled(old: TableView, now: TableView): Award | null {
  return now.contest !== old.contest || now.award === null ? old.award : null;
}

function uncovered({ award }: TableView, you: number | null): Landing[] {
  return (award?.shown ?? []).flatMap((cards, seat) => cards.map(id => ({ selector: `${spotOf(seat)} ${cardOf(id)}`, from: seat === you ? measured(`#hand ${cardOf(id)}`) : handOf(seat) })));
}

function laid(old: TableView, now: TableView, you: number | null): Landing[] {
  return now.run.filter(({ card }) => !old.gone.includes(card) && card !== started()).map(({ card, seat }) => ({ selector: `#run ${cardOf(card)}`, from: seat === you ? measured(`#hand ${cardOf(card)}`) : handOf(seat) }));
}

function paying(old: TableView, { seat }: Award): () => void {
  const piles = [
    { amount: potOf(old.contest, old.players.length), from: measured('#pots .now .chips') },
    ...old.players.flatMap(({ bet }, better) => (bet === 0 ? [] : [{ amount: bet, from: measured(`${spotOf(better)} .chips`) }])),
  ];
  const { x, y, width, height } = purse(seat);
  return () => {
    if (still()) return;
    for (const { amount, from } of piles) glide(chips(amount), from, new DOMRect(x + (width - from.width) / 2, y + (height - from.width) / 2, from.width, from.width), from.width, PAYING);
    sound(['chip'], PAYING);
    hold(PAYING);
  };
}

function dealt(old: TableView | null, now: TableView, you: number | null): string[][] {
  const each = old === null ? Infinity : (old.stock - now.stock) / now.players.length;
  return handsOf(now, you).map((hand, seat) => (seat === you ? now.fresh.map(id => `#hand ${cardOf(id)}`) : hand.slice(-each)));
}

function begun(last: TableView | null, now: TableView | null): boolean {
  return now !== null && last?.outcome !== null && now.outcome === null && now.contest === 0 && now.players.every(({ standing }) => standing === 'waiting');
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = stoppaIn(shown);
  const old = stoppaIn(continuous);
  const fresh = begun(stoppaIn(last), now);
  const going = old !== null && now !== null && old.outcome === null;
  const won = going ? settled(old, now) : null;
  const pay = going && won !== null ? paying(old, won) : null;
  const flights = going ? [flying(bets(old, now), 'chip'), flying(laid(old, now, you), 'discard')] : [];
  const reveals = fresh || (going && (old.award === null || won !== null));
  const shared = going && now.stock < old.stock;
  if (fresh || shared) store.arranged = null;
  forgetAnswer();
  if (continuous === null) takeBack();
  else keepStarted(now, you);
  return () => {
    pay?.();
    const reveal = now !== null && reveals ? flying(uncovered(now, you), 'discard') : null;
    if (now !== null && (fresh || shared)) dealTo(dealt(shared ? old : null, now, you), [], DEAL, waiting());
    for (const fly of flights) fly();
    reveal?.();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
