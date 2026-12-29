import { RANKS, type Suit } from '../../game/neapolitan.ts';
import { dealt } from '../../solitaire/deal.ts';
import { bestMove, DEALT, fits, isStuck, isWon, laidOut, type Move, moved, outer, PILES, type Table } from '../../solitaire/table.ts';
import { wireDecks } from '../decking.ts';
import { element } from '../dom.ts';
import { wireSaving } from '../saving.ts';
import { count } from '../shapes.ts';
import { wireVisits } from '../visits.ts';
import { cardButtons, drawn, glide } from './cards.ts';
import { playing } from './playing.ts';

const THRESHOLD = 6;
const SUITS: readonly Suit[] = [0, 1, 2, 3];

interface Lift {
  readonly card: HTMLButtonElement;
  readonly from: number;
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  moving: boolean;
}

wireVisits();
wireSaving();
wireDecks('i giorni di fila contano nei giochi al tavolo, non nei solitari');
const table = element('table', HTMLElement);
const cardOf = cardButtons();
let lift: Lift | null = null;
let dragged = false;

function moveOf(value: unknown): Move {
  if (typeof value !== 'object' || value === null || !('from' in value) || !('to' in value)) throw new Error('a saved move is malformed');
  return { from: count(value.from), to: count(value.to) };
}

function spots(): HTMLElement[] {
  return [...table.querySelectorAll<HTMLElement>('[data-spot]')];
}

function spotOf(item: Element): number {
  const spot = item.closest<HTMLElement>('[data-spot]')?.dataset.spot;
  if (spot === undefined) throw new Error('a card lies nowhere');
  return Number(spot);
}

function render(now: Table): void {
  for (const row of spots()) {
    const spot = spotOf(row);
    if (spot === PILES) continue;
    const ids = now.rows[spot] ?? [];
    row.style.setProperty('--gaps', String(Math.max(1, ids.length - 1)));
    const held = ids.map(cardOf);
    held.forEach((card, index) => { card.disabled = index < held.length - 1; });
    row.replaceChildren(...held);
  }
  for (const suit of SUITS) {
    const top = suit * RANKS + (now.piles[suit] ?? 0) - 1;
    element(`pile-${String(suit)}`, HTMLElement).replaceChildren(drawn(top));
  }
}

const match = playing({ name: 'solitaire', cards: DEALT, dealt, laidOut, moved, moveOf, isWon, isStuck, render });

function play(move: Move, from: DOMRect): void {
  const id = outer(match.table(), move.from);
  if (id === null) throw new Error('an empty row has no card to move');
  match.play(move);
  const landed = move.to === PILES ? table.querySelector<HTMLElement>(`#pile-${String(Math.floor(id / RANKS))} img`) : cardOf(id);
  if (landed !== null) glide(landed, from);
}

function pressed(target: EventTarget | null): HTMLButtonElement | null {
  const card = target instanceof Element ? target.closest('.card') : null;
  return card instanceof HTMLButtonElement && !card.disabled ? card : null;
}

function targetAt(event: PointerEvent, from: number): number | null {
  const under = document.elementsFromPoint(event.clientX, event.clientY).map(item => item.closest<HTMLElement>('[data-spot]')).find(item => item !== null);
  if (under === undefined) return null;
  const to = spotOf(under);
  return fits(match.table(), { from, to }) ? to : null;
}

function mark(to: number | null): void {
  for (const spot of spots()) spot.classList.toggle('over', to !== null && spotOf(spot) === to);
}

function drop(event: PointerEvent, landed: boolean): void {
  if (lift?.pointer !== event.pointerId) return;
  const { card, from, moving } = lift;
  lift = null;
  mark(null);
  if (!moving) return;
  const at = card.getBoundingClientRect();
  const to = landed ? targetAt(event, from) : null;
  card.style.transform = '';
  card.classList.remove('held');
  if (to === null) glide(card, at);
  else play({ from, to }, at);
}

table.addEventListener('pointerdown', event => {
  dragged = false;
  const card = pressed(event.target);
  if (card === null || lift !== null || event.button !== 0) return;
  lift = { card, from: spotOf(card), pointer: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
});
addEventListener('pointermove', event => {
  if (lift?.pointer !== event.pointerId) return;
  const [dx, dy] = [event.clientX - lift.x, event.clientY - lift.y];
  if (!lift.moving && Math.hypot(dx, dy) < THRESHOLD) return;
  lift.moving = true;
  dragged = true;
  lift.card.classList.add('held');
  lift.card.style.transform = `translate(${String(dx)}px, ${String(dy)}px)`;
  mark(targetAt(event, lift.from));
});
addEventListener('pointerup', event => { drop(event, true); });
addEventListener('pointercancel', event => { drop(event, false); });
table.addEventListener('click', ({ target, detail }) => {
  const card = pressed(target);
  if (card === null || (dragged && detail !== 0)) return;
  const move = bestMove(match.table(), spotOf(card));
  if (move !== null) play(move, card.getBoundingClientRect());
});
