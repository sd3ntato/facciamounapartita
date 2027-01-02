import { RANKS } from '../../game/neapolitan.ts';
import { PYRAMID } from '../../solitaire/puzzle.ts';
import { CARDS, fits, levelOf, type Move, type Pyramid, reachable, TURN, turnable } from '../../solitaire/pyramid.ts';
import { wireDecks } from '../decking.ts';
import { ITALIAN } from '../decks.ts';
import { element, make } from '../dom.ts';
import { still } from '../motion.ts';
import { picture } from '../neapolitan.ts';
import { wireSaving } from '../saving.ts';
import { count } from '../shapes.ts';
import { followAccount } from '../social/tastes.ts';
import { wireVisits } from '../visits.ts';
import { applaud } from './applause.ts';
import { cardButtons, drawn, glide } from './cards.ts';
import { playing } from './playing.ts';

const LEAVE = 200;
const DRAWING = { picture, height: ITALIAN.height };

wireVisits();
followAccount();
wireSaving();
wireDecks('i giorni di fila contano nei giochi al tavolo, non nei solitari');
const cardOf = cardButtons(DRAWING);
const lying = element('lying', HTMLElement);
const stock = element('stock', HTMLButtonElement);
const waste = element('waste', HTMLElement);
let picked: number | null = null;

function moveOf(value: unknown): Move {
  if (!Array.isArray(value)) throw new Error('a saved move is malformed');
  return value.map(count);
}

function mark(): void {
  for (const id of CARDS) {
    const card = cardOf(id);
    card.classList.toggle('picked', id === picked);
    card.ariaPressed = String(id === picked);
  }
}

function render(table: Pyramid): void {
  const free = reachable(table);
  picked = null;
  lying.replaceChildren(...table.lying.flatMap((id, place) => {
    if (id === null) return [];
    const card = cardOf(id);
    const level = levelOf(place);
    card.disabled = !free.includes(id);
    card.style.setProperty('--level', String(level));
    card.style.setProperty('--across', String(place - level * (level + 1) / 2 - level / 2));
    return [card];
  }));
  const shown = table.waste.at(-1);
  if (shown !== undefined) cardOf(shown).disabled = !free.includes(shown);
  waste.replaceChildren(...shown === undefined ? [] : [cardOf(shown)]);
  stock.disabled = !turnable(table);
  stock.classList.toggle('spent', table.stock.length === 0);
  element('left', HTMLElement).textContent = String(table.stock.length);
  mark();
}

function kings(): HTMLImageElement[] {
  return CARDS.filter(id => id % RANKS === RANKS - 1).slice(0, 3).map(id => drawn(id, DRAWING));
}

const match = playing({ name: 'pyramid', title: () => 'solitario piramide', fan: kings, slot: () => 'pyramid', puzzle: () => PYRAMID, moveOf, render });

function leave(id: number): () => void {
  const card = cardOf(id);
  const box = card.getBoundingClientRect();
  const ghost = make('div', 'leaving', '');
  ghost.append(...[...card.children].map(child => child.cloneNode(true)));
  return () => {
    if (still()) return;
    const around = element('table', HTMLElement).getBoundingClientRect();
    ghost.style.left = `${String(box.left - around.left)}px`;
    ghost.style.top = `${String(box.top - around.top)}px`;
    element('table', HTMLElement).append(ghost);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }], { duration: LEAVE, easing: 'ease-out' }).addEventListener('finish', () => { ghost.remove(); });
  };
}

function take(move: Move): void {
  const leaving = move.map(leave);
  const reveal = match.play(move);
  for (const go of leaving) go();
  if (reveal === null) return;
  applaud(reveal, {
    cards: CARDS.map(id => drawn(id, DRAWING)),
    from: [lying],
    delay: LEAVE,
  });
}

function press(id: number): void {
  if (!reachable(match.table()).includes(id)) return;
  const pair = [picked, id].filter(card => card !== null);
  const chosen = [[id], pair].find(move => fits(match.table(), move));
  if (chosen !== undefined) {
    take(chosen);
    return;
  }
  picked = picked === id ? null : id;
  mark();
}

element('table', HTMLElement).addEventListener('click', ({ target }) => {
  const card = target instanceof Element ? target.closest('.card') : null;
  const id = CARDS.find(known => cardOf(known) === card);
  if (id !== undefined) press(id);
});
stock.addEventListener('click', () => {
  const from = stock.getBoundingClientRect();
  match.play(TURN);
  const shown = match.table().waste.at(-1);
  if (shown !== undefined) glide(cardOf(shown), from);
});
