import { KING } from '../../game/french.ts';
import { bestMove, CARDS, COLUMNS, DEAL, dealable, fits, isStuck, isWon, laidOut, type Level, LEVELS, type Move, moved, runOf, shownAs, type Spider } from '../../solitaire/spider.ts';
import { dealt } from '../../solitaire/winnable.ts';
import { wireDecks } from '../decking.ts';
import { FRENCH } from '../decks.ts';
import { element, make } from '../dom.ts';
import { picture } from '../french.ts';
import { wireSaving } from '../saving.ts';
import { count } from '../shapes.ts';
import { wireVisits } from '../visits.ts';
import { cardButtons, drawn, glide } from './cards.ts';
import { spotOf, spots, wireDragging } from './dragging.ts';
import { playing } from './playing.ts';

const LEVEL_KEY = 'spider-level';
const DRAWING = { picture: (id: number) => picture(shownAs(id, level).id), height: FRENCH.height };

function savedLevel(): Level {
  return LEVELS.find(known => String(known) === localStorage.getItem(LEVEL_KEY)) ?? 1;
}

wireVisits();
wireSaving();
wireDecks('i giorni di fila contano nei giochi al tavolo, non nei solitari');
let level = savedLevel();
const table = element('table', HTMLElement);
const stock = element('stock', HTMLButtonElement);
const done = element('done', HTMLElement);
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
  done.replaceChildren(...now.done.map(id => drawn(id + KING - 1, DRAWING)));
}

const match = playing({
  name: 'spider',
  slot: () => `spider-${String(level)}`,
  cards: CARDS,
  dealt: shuffle => dealt(shuffle, level),
  laidOut: deck => laidOut(deck, level),
  moved,
  moveOf,
  isWon,
  isStuck,
  render,
});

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
  if (!dealable(match.table())) {
    element('end', HTMLElement).textContent = 'prima riempi le colonne vuote';
    return;
  }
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
    const move = bestMove(match.table(), spotOf(card), lifted(card).length);
    if (move !== null) play(move, lifted(card), lifted(card).map(item => item.getBoundingClientRect()));
  },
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
