import { untouched } from '../../fair/deal.ts';
import type { TableView } from '../../fair/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { chips } from '../betting/chips.ts';
import { closing } from '../closing.ts';
import { deal } from '../dealing.ts';
import { back, face } from '../face.ts';
import { glide } from '../glide.ts';
import { fanOf, measured } from '../landing.ts';
import { FLIGHT, launchAll, still } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { store } from '../store.ts';
import { look } from './look.ts';
import { fairIn } from './tables.ts';

const DEAL = 900;
const MOVING = 600;
const STAGGER = 60;

function purse(seat: number): DOMRect {
  return measured(`.seat[data-seat="${String(seat)}"] .tag`);
}

function middle({ x, y, width, height }: DOMRect, size: DOMRect): DOMRect {
  return new DOMRect(x + (width - size.width) / 2, y + (height - size.height) / 2, size.width, size.height);
}

function goodsNow(): string {
  return [...document.querySelectorAll<HTMLElement>('#goods>*')].map(({ dataset }) => dataset.card ?? '-').join();
}

function brought(old: TableView | null, now: TableView, you: number | null): () => void {
  const before = goodsNow();
  const { lot } = now;
  const seller = lot?.seller ?? null;
  const from = seller === null ? null : seller === you ? measured(`#hand [data-card="${String(lot?.cards?.[0])}"]`) : measured(fanOf(seller));
  const changed = old?.lots !== now.lots || old.drawn.length !== now.drawn.length || (old.lot === null && lot !== null);
  return () => {
    const count = document.querySelectorAll('#goods>*').length;
    if (!changed || now.phase === 'market' || count === 0 || (before === goodsNow() && before !== '' && !before.includes('-'))) return;
    const start = waiting();
    launchAll(Array.from({ length: count }, (_, at) => ({ selector: `#goods>:nth-child(${String(at + 1)})`, from: from ?? measured('#stock .back'), delay: start + at * STAGGER })));
    sound(['discard'], start + FLIGHT);
    hold(start + FLIGHT + count * STAGGER);
  };
}

function offered(old: TableView, now: TableView): () => void {
  const best = now.lot?.best ?? null;
  if (best === null || best.amount === (old.lot?.best?.amount ?? 0)) return () => undefined;
  const from = purse(best.seat);
  return () => {
    const start = waiting();
    launchAll([{ selector: `.spot[data-key="${String(best.seat)}"] .chips`, from, delay: start }]);
    sound(['chip'], start + FLIGHT);
    hold(start + FLIGHT);
  };
}

function handedOver({ lot, phase }: TableView, now: TableView, you: number | null): () => void {
  if (phase !== 'sold' || !lot?.best || now.phase === 'sold') return () => undefined;
  const { best, seller } = lot;
  const paid = measured(`.spot[data-key="${String(best.seat)}"] .chips`);
  const cards = [...document.querySelectorAll<HTMLElement>('#goods>*')].map(shown => ({ box: shown.getBoundingClientRect(), id: shown.dataset.card }));
  const receiver = best.seat === you ? measured('#hand') : measured(`.seat[data-seat="${String(best.seat)}"] .fan`);
  const till = seller === null ? measured('#prizes') : purse(seller);
  return () => {
    if (still()) return;
    for (const { box, id } of cards) glide(id === undefined ? back() : face(Number(id)), box, middle(receiver, box), box.width, MOVING);
    glide(chips(best.amount), paid, middle(till, paid), paid.width, MOVING);
    sound(['draw', 'chip'], MOVING);
    hold(MOVING);
  };
}

function awarded(old: TableView, now: TableView): () => void {
  const at = now.prizes.length - 1;
  const won = now.prizes[at];
  if (won === undefined || won.seat === null || old.prizes.length === now.prizes.length) return () => undefined;
  const { seat } = won;
  return () => {
    if (still()) return;
    const from = measured(`#prizes>:nth-child(${String(at + 1)}) b`);
    glide(chips(won.chips), from, middle(purse(seat), from), from.width, MOVING);
    sound(['chip'], waiting() + MOVING);
  };
}

function begun(last: TableView | null, now: TableView): boolean {
  return last?.outcome !== null && now.outcome === null && untouched(now);
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = fairIn(shown);
  const old = fairIn(continuous);
  forgetAnswer();
  if (now === null) return () => undefined;
  const fresh = begun(fairIn(last), now);
  if (fresh) store.arranged = null;
  const going = old?.outcome === null ? old : null;
  const steps = going === null ? [] : [handedOver(going, now, you), offered(going, now), brought(going, now, you), awarded(going, now)];
  const first = fresh ? brought(null, now, you) : null;
  return () => {
    if (fresh) deal(now, you, [], DEAL, waiting());
    first?.();
    for (const step of steps) step();
    if (continuous !== null) sound(closing(look, old, now, you), waiting());
  };
}
