import type { AsinoName } from '../../asino/cards.ts';
import { pairsIn } from '../../asino/play.ts';
import type { TableView } from '../../asino/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { element, make } from '../dom.ts';
import { face } from '../face.ts';
import { renew } from '../renewing.ts';

const ROW: Readonly<Record<AsinoName, number>> = { asino: 5, 'uomo-nero': 16 };

function offered({ source, players, nudged, pulls }: TableView): HTMLElement[] {
  if (source === null) return [];
  const { cards } = entry(players, source, 'player');
  return Array.from({ length: cards }, (_, at) => {
    const card = make('button', at === nudged ? 'back nudged' : 'back', '');
    card.type = 'button';
    card.dataset.key = `${String(pulls)} ${String(at)}`;
    card.dataset.at = String(at);
    card.setAttribute('aria-label', `carta ${String(at + 1)} di ${String(cards)}`);
    return card;
  });
}

export function wireOffered(): void {
  element('offered', HTMLElement).addEventListener('click', ({ target }) => {
    const at = target instanceof HTMLElement ? target.dataset.at : undefined;
    if (at !== undefined) answer({ type: 'pull', at: Number(at) });
  });
}

export function renderBoard({ you }: AnyView, table: TableView): void {
  const { game, phase, pull, stock, turn, hand, source, nudged, outcome } = table;
  renew(element('stock', HTMLElement), [make('span', stock === 0 && phase !== 'pairing' ? 'back none' : 'back', '')]);
  element('left-over', HTMLElement).textContent = stock === 0 ? '' : stock === 2 ? '1 coppia' : `${String(stock / 2)} coppie`;
  renew(element('pair', HTMLElement), outcome === null && phase === 'shown' ? (pull?.pair ?? []).map(face) : []);
  const choosing = you !== null && phase === 'play' && turn === you;
  const fan = element('offered', HTMLElement);
  fan.hidden = !choosing;
  renew(fan, choosing ? offered(table) : []);
  const held = element('hand', HTMLElement);
  const count = hand?.length ?? 0;
  held.classList.toggle('many', count > ROW[game]);
  held.style.setProperty('--row', String(Math.ceil(count / 2)));
  const raised = phase === 'pairing' ? pairsIn(game, hand ?? []).flat() : source === you && nudged !== null ? [hand?.[nudged]] : [];
  for (const shown of held.querySelectorAll<HTMLElement>('.card')) shown.classList.toggle('picked', raised.includes(Number(shown.dataset.card)));
}

