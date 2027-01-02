import { KING } from '../../game/french.ts';
import { hinting } from '../../solitaire/hinting.ts';
import { spiderName, spiderOf } from '../../solitaire/puzzle.ts';
import { bestMove, COLUMNS, DEAL, dealable, fits, isWon, type Level, LEVELS, type Move, runOf, shownAs, type Spider } from '../../solitaire/spider.ts';
import { wireDecks } from '../decking.ts';
import { FRENCH } from '../decks.ts';
import { element, make } from '../dom.ts';
import { pictureInColumn } from '../french.ts';
import { nudge } from '../motion.ts';
import { renew } from '../renewing.ts';
import { wireSaving } from '../saving.ts';
import { count } from '../shapes.ts';
import { followAccount } from '../social/tastes.ts';
import { wireVisits } from '../visits.ts';
import { cardButtons, drawn, glide } from './cards.ts';
import { spotOf, spots, wireDragging } from './dragging.ts';
import { playing } from './playing.ts';

const LEVEL_KEY = 'spider-level';
const DRAWING = { picture: (id: number) => pictureInColumn(shownAs(id, level).id), height: FRENCH.height };

function savedLevel(): Level {
  return LEVELS.find(known => String(known) === localStorage.getItem(LEVEL_KEY)) ?? 1;
}

wireVisits();
followAccount();
wireSaving();
wireDecks('i giorni di fila contano nei giochi al tavolo, non nei solitari');
const hintFor = hinting();
let advised: Move | null = null;
let level = savedLevel();
const table = element('table', HTMLElement);
const stock = element('stock', HTMLButtonElement);
const done = element('done', HTMLElement);
const hint = element('hint', HTMLButtonElement);
const cardOf = cardButtons(DRAWING);

function moveOf(value: unknown): Move {
  if (typeof value !== 'object' || value === null || !('from' in value) || !('count' in value) || !('to' in value)) throw new Error('a saved move is malformed');
  return { from: count(value.from), count: count(value.count), to: count(value.to) };
}

function render(now: Spider): void {
  for (const place of spots(table)) {
    const column = now.columns[spotOf(place)];
    if (column === undefined) throw new Error('the page has too many columns');
    const { cards, covered } = column;
    const free = cards.length - runOf(now, column);
    place.style.setProperty('--covered', String(covered));
    place.style.setProperty('--gaps', String(Math.max(1, cards.length - covered - 1)));
    place.replaceChildren(...cards.map((id, index) => {
      if (index < covered) return make('span', 'back', '');
      const card = cardOf(id);
      card.disabled = index < free;
      return card;
    }));
  }
  stock.disabled = now.stock.length === 0;
  stock.classList.toggle('spent', now.stock.length === 0);
  element('left', HTMLElement).textContent = String(now.stock.length / COLUMNS);
  renew(done, now.done.map(id => drawn(id + KING - 1, DRAWING)));
  hint.disabled = isWon(now);
  unmark();
}

function unmark(): void {
  advised = null;
  hint.ariaPressed = 'false';
  for (const marked of table.querySelectorAll('.advised')) marked.classList.remove('advised');
}

function columnAt(index: number): HTMLElement {
  const column = spots(table).find(place => spotOf(place) === index);
  if (column === undefined) throw new Error(`the page has no column ${String(index)}`);
  return column;
}

function advise(move: Move): void {
  advised = move;
  hint.ariaPressed = 'true';
  if (move.from === DEAL.from) {
    stock.classList.add('advised');
    return;
  }
  for (const card of [...columnAt(move.from).children].slice(-move.count)) card.classList.add('advised');
  const target = columnAt(move.to);
  (target.lastElementChild ?? target).classList.add('advised');
}

function showRun(column: HTMLElement): void {
  for (const card of column.querySelectorAll<HTMLElement>('.card:enabled')) nudge(card);
}

const match = playing({ name: 'spider', slot: () => spiderName(level), puzzle: () => spiderOf(level), moveOf, render });

function lifted(card: HTMLButtonElement): HTMLElement[] {
  const cards = [...card.closest('[data-spot]')?.querySelectorAll<HTMLElement>('.card') ?? []];
  return cards.slice(cards.indexOf(card));
}

function moveFrom(card: HTMLButtonElement, to: number): Move {
  return { from: spotOf(card), count: lifted(card).length, to };
}

function play(move: Move, cards: readonly HTMLElement[], boxes: readonly DOMRect[]): void {
  const before = match.table().done.length;
  match.play(move);
  cards.forEach((card, index) => {
    const box = boxes[index];
    if (box !== undefined && card.isConnected) glide(card, box);
  });
  const whole = done.lastElementChild;
  const [box] = boxes;
  if (match.table().done.length > before && whole instanceof HTMLElement && box !== undefined) glide(whole, box);
}

function deal(): void {
  if (!dealable(match.table())) return;
  const from = stock.getBoundingClientRect();
  const dealing = match.table().stock.slice(0, COLUMNS);
  match.play(DEAL);
  for (const card of dealing.map(cardOf)) if (card.isConnected) glide(card, from);
}

wireDragging(table, {
  lifts: lifted,
  fits: (card, to) => fits(match.table(), moveFrom(card, to)),
  put: (card, to, boxes) => { play(moveFrom(card, to), lifted(card), boxes); },
  tap: card => {
    const [from, count] = [spotOf(card), lifted(card).length];
    const move = advised?.from === from && advised.count === count ? advised : bestMove(match.table(), from, count);
    if (move === null) showRun(columnAt(spotOf(card)));
    else play(move, lifted(card), lifted(card).map(item => item.getBoundingClientRect()));
  },
});
table.addEventListener('click', ({ target }) => {
  const column = target instanceof Element && target.closest('.card') === null ? target.closest<HTMLElement>('[data-spot]') : null;
  if (column !== null) showRun(column);
});
hint.addEventListener('click', () => {
  if (hint.ariaPressed === 'true') {
    unmark();
    return;
  }
  const move = hintFor(match.table());
  if (move === null) element('end', HTMLElement).textContent = 'non vedo mosse utili';
  else advise(move);
});
stock.addEventListener('click', deal);
for (const choice of document.querySelectorAll<HTMLInputElement>('#suits input')) {
  const known = LEVELS.find(suits => String(suits) === choice.value);
  if (known === undefined) throw new Error('the page offers an unknown level');
  choice.checked = known === level;
  choice.addEventListener('change', () => {
    level = known;
    localStorage.setItem(LEVEL_KEY, String(level));
    match.reopen();
  });
}
