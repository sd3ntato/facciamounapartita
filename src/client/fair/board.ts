import { FIGURES } from '../../fair/figures.ts';
import { lotsFor, prizesOf } from '../../fair/course.ts';
import type { TableView } from '../../fair/table.ts';
import type { AnyView } from '../../views.ts';
import { chips } from '../betting/chips.ts';
import { renderRaises } from '../betting/raises.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { spotOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { prizeName } from './names.ts';

function prize({ pot, prizes, players }: TableView, view: AnyView, at: number): HTMLElement {
  const won = prizes[at];
  const shown = make('div', 'prize', '');
  shown.dataset.key = String(at);
  shown.classList.toggle('gone', won?.seat === null);
  const amount = prizesOf(pot)[at];
  if (amount === undefined) throw new Error(`there is no ${prizeName(at)} for ${String(players.length)} players`);
  shown.append(won === undefined ? back() : face(won.card), make('b', '', String(amount)), make('span', 'winner', won === undefined ? '' : won.seat === null ? 'nessuno' : won.seat === view.you ? 'tu' : seatName(view, won.seat)));
  return shown;
}

function goods({ lot, fresh, phase, drawn }: TableView): HTMLElement[] {
  if (phase === 'market') return FIGURES.filter(({ id }) => !drawn.includes(id)).map(({ id }) => face(id));
  if (lot === null) return fresh.map(face);
  return lot.cards === null ? Array.from({ length: lot.size }, back) : lot.cards.map(face);
}

function caption(view: AnyView, { lot, lots, drawn, players, phase }: TableView): string {
  if (lot !== null && lot.seller !== null) return lot.seller === view.you ? 'vendi tu' : `vende ${seatName(view, lot.seller)}`;
  if (lot !== null) return `lotto ${String(lots)} di ${String(lotsFor(players.length))}${lot.cards === null ? ', al buio' : ''}`;
  if (phase === 'market') return `${String(FIGURES.length - drawn.length)} figure ancora in gioco`;
  return '';
}

function spot(view: AnyView, { lot }: TableView, seat: number): HTMLElement[] {
  if (lot === null) return [];
  const { best, out } = lot;
  const leading = best?.seat === seat;
  if (!leading && !out.includes(seat)) return [];
  const shown = make('div', ['spot', ...spotOf(view, seat)].join(' '), '');
  shown.dataset.key = String(seat);
  if (leading) shown.append(chips(best.amount));
  shown.append(make('span', 'word', leading ? String(best.amount) : 'passa'));
  return [shown];
}

export function renderBoard(view: AnyView, table: TableView): void {
  renew(element('stock', HTMLElement), [back()]);
  renew(element('prizes', HTMLElement), prizesOf(table.pot).map((_, at) => prize(table, view, at)));
  element('goods', HTMLElement).classList.toggle('left-over', table.phase === 'market');
  renew(element('goods', HTMLElement), goods(table));
  renew(element('spots', HTMLElement), table.players.flatMap((_, seat) => spot(view, table, seat)));
  element('caption', HTMLElement).textContent = caption(view, table);
}

export function renderOffers({ you }: AnyView, { phase, turn, lot, players }: TableView): void {
  const asked = (phase === 'bid' || phase === 'market') && you !== null && turn === you;
  show('bets', asked);
  if (!asked) return;
  const best = lot?.best?.amount ?? 0;
  element('fold', HTMLButtonElement).textContent = phase === 'market' ? 'non vendo' : 'passo';
  renderRaises(phase === 'market' ? 0 : (players[you]?.chips ?? 0) - best, best === 0 ? 'offri' : 'rilancia di');
}

export function renderLost({ phase, fresh, prizes }: TableView): void {
  const lost = phase === 'drawn' && prizes.length === 0 ? fresh : [];
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('aside', lost.includes(Number(shown.dataset.card)));
}
