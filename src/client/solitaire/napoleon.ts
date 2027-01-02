import { RANKS, type Suit } from '../../game/neapolitan.ts';
import { NAPOLEON } from '../../solitaire/puzzle.ts';
import { bestMove, fits, type Move, outer, PILES, type Table } from '../../solitaire/table.ts';
import { wireDecks } from '../decking.ts';
import { ITALIAN } from '../decks.ts';
import { element } from '../dom.ts';
import { picture } from '../neapolitan.ts';
import { renew } from '../renewing.ts';
import { wireSaving } from '../saving.ts';
import { count } from '../shapes.ts';
import { followAccount } from '../social/tastes.ts';
import { wireVisits } from '../visits.ts';
import { cardButtons, drawn, glide } from './cards.ts';
import { spotOf, spots, wireDragging } from './dragging.ts';
import { playing } from './playing.ts';

const SUITS: readonly Suit[] = [0, 1, 2, 3];

const DRAWING = { picture, height: ITALIAN.height };

wireVisits();
followAccount();
wireSaving();
wireDecks('i giorni di fila contano nei giochi al tavolo, non nei solitari');
const table = element('table', HTMLElement);
const cardOf = cardButtons(DRAWING);

function moveOf(value: unknown): Move {
  if (typeof value !== 'object' || value === null || !('from' in value) || !('to' in value)) throw new Error('a saved move is malformed');
  return { from: count(value.from), to: count(value.to) };
}

function render(now: Table): void {
  for (const row of spots(table)) {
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
    renew(element(`pile-${String(suit)}`, HTMLElement), [drawn(top, DRAWING)]);
  }
}

const match = playing({ name: 'solitaire', slot: () => 'solitaire', puzzle: () => NAPOLEON, moveOf, render });

function play(move: Move, from: DOMRect): void {
  const id = outer(match.table(), move.from);
  if (id === null) throw new Error('an empty row has no card to move');
  match.play(move);
  const landed = move.to === PILES ? table.querySelector<HTMLElement>(`#pile-${String(Math.floor(id / RANKS))} img`) : cardOf(id);
  if (landed !== null) glide(landed, from);
}

wireDragging(table, {
  lifts: card => [card],
  fits: (card, to) => fits(match.table(), { from: spotOf(card), to }),
  put: (card, to, [at]) => { if (at !== undefined) play({ from: spotOf(card), to }, at); },
  tap: card => {
    const move = bestMove(match.table(), spotOf(card));
    if (move !== null) play(move, card.getBoundingClientRect());
  },
});
