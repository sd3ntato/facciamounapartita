import type { Said } from '../../cucu/state.ts';
import type { TableView } from '../../cucu/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';

const SPOKEN: Readonly<Record<Said, string>> = { keeps: 'tiene', swaps: 'cambia', draws: 'pesca', cucu: 'cucù!' };

function wordFor({ players, result }: TableView, seat: number): string {
  const { said } = entry(players, seat, 'player');
  if (result?.lowest.includes(seat) === true) return result.counts ? '−1 vita' : 'la più bassa';
  return result === null && said !== null ? SPOKEN[said] : '';
}

function spot(view: AnyView, table: TableView, seat: number): HTMLElement {
  const { open } = entry(table.players, seat, 'player');
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  shown.classList.toggle('beaten', table.result?.lowest.includes(seat) === true);
  if (open !== null && seat !== view.you) {
    const row = make('span', 'shown', '');
    row.append(face(open));
    shown.append(row);
  }
  const word = wordFor(table, seat);
  if (word !== '') shown.append(make('span', 'word', word));
  return shown;
}

export function renderBoard(view: AnyView, table: TableView): void {
  renew(element('stock', HTMLElement), [back()]);
  renew(element('spots', HTMLElement), table.outcome === null ? table.players.map((_, seat) => spot(view, table, seat)) : []);
}

export function renderChoices({ you }: AnyView, { phase, turn, dealer }: TableView): void {
  const asked = phase === 'play' && you !== null && turn === you;
  show('bets', asked);
  if (asked) element('exchange', HTMLButtonElement).textContent = turn === dealer ? 'pesco' : 'cambio';
}
