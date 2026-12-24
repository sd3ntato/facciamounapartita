import { RANKS, type Suit } from '../../game/neapolitan.ts';
import { shuffled } from '../../game/random.ts';
import { dealt } from '../../solitaire/deal.ts';
import { bestMove, fits, isStuck, isWon, type Move, outer, PILES } from '../../solitaire/table.ts';
import { element, make, show } from '../dom.ts';
import { shift } from '../motion.ts';
import { picture } from '../neapolitan.ts';
import { offset } from '../offset.ts';
import { tell, wireVisits } from '../visits.ts';
import { type Match, savedMatch, saveMatch, tableOf } from './saved.ts';

const THRESHOLD = 6;
const GLIDE = 220;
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
const table = element('table', HTMLElement);
const cards = new Map<number, HTMLButtonElement>();
let match = opened();
let lift: Lift | null = null;
let dragged = false;

function fresh(): Match {
  const dealing = { deck: dealt(shuffled), moves: [], begun: false };
  saveMatch(dealing);
  return dealing;
}

function opened(): Match {
  try {
    return savedMatch() ?? fresh();
  } catch (error) {
    reportError(error);
    return fresh();
  }
}

function drawn(id: number): HTMLImageElement {
  const { src, alt } = picture(id);
  const image = make('img', '', '');
  image.src = `/${src}`;
  image.alt = alt;
  image.width = 300;
  image.height = 484;
  image.draggable = false;
  return image;
}

function cardOf(id: number): HTMLButtonElement {
  const known = cards.get(id);
  if (known !== undefined) return known;
  const card = make('button', 'card', '');
  card.type = 'button';
  card.append(drawn(id));
  cards.set(id, card);
  return card;
}

function spots(): HTMLElement[] {
  return [...table.querySelectorAll<HTMLElement>('[data-spot]')];
}

function spotOf(item: Element): number {
  const spot = item.closest<HTMLElement>('[data-spot]')?.dataset.spot;
  if (spot === undefined) throw new Error('a card lies nowhere');
  return Number(spot);
}

function render(): void {
  const now = tableOf(match);
  const focused = document.activeElement;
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
  if (focused instanceof HTMLButtonElement && focused.isConnected && !focused.disabled) focused.focus({ preventScroll: true });
  const won = isWon(now);
  element('end', HTMLElement).textContent = won ? `hai vinto in ${String(match.moves.length)} mosse` : isStuck(now) ? 'non ci sono più mosse' : '';
  element('undo', HTMLButtonElement).disabled = match.moves.length === 0 || won;
  element('restart', HTMLButtonElement).disabled = match.moves.length === 0;
  show('table', true);
}

function glide(item: HTMLElement, from: DOMRect): void {
  const start = offset(item, from);
  if (start === null) return;
  item.classList.add('gliding');
  const flight = shift(item, start, GLIDE, 'ease-out', 'glide');
  if (flight === null) item.classList.remove('gliding');
  else flight.addEventListener('finish', () => { item.classList.remove('gliding'); });
}

function change(next: Match): void {
  match = next;
  saveMatch(match);
  render();
}

function play(move: Move): void {
  const before = tableOf(match);
  const id = outer(before, move.from);
  if (id === null) throw new Error('an empty row has no card to move');
  const from = cardOf(id).getBoundingClientRect();
  if (!match.begun) tell('click', 'solitaire-begun');
  change({ ...match, moves: [...match.moves, move], begun: true });
  if (isWon(tableOf(match))) tell('click', 'solitaire-won');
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
  return fits(tableOf(match), { from, to }) ? to : null;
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
  if (to !== null) play({ from, to });
  card.style.transform = '';
  card.classList.remove('held');
  if (to === null) glide(card, at);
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
  const move = bestMove(tableOf(match), spotOf(card));
  if (move !== null) play(move);
});
element('undo', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: match.moves.slice(0, -1) }); });
element('restart', HTMLButtonElement).addEventListener('click', () => { change({ ...match, moves: [] }); });
element('another', HTMLButtonElement).addEventListener('click', () => { change(fresh()); });
render();
