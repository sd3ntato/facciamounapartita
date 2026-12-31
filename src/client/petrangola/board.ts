import type { Said } from '../../petrangola/state.ts';
import { HAND } from '../../petrangola/moves.ts';
import type { TableView } from '../../petrangola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { isWanted, want } from './choosing.ts';
import { worthName } from './names.ts';

const SPOKEN: Readonly<Record<Said, string>> = { knocks: 'bussa', swaps: 'cambia', rests: 'sta', keeps: 'tiene le sue', switches: 'prende il monte' };

function wordFor({ players, result, knocker, barter }: TableView, seat: number): string {
  const { said, open } = entry(players, seat, 'player');
  if (result !== null) {
    if (open.length === 0) return '';
    const change = (result.aces.includes(seat) ? 1 : 0) - (result.counts && result.lowest.includes(seat) ? 1 : 0);
    return `${worthName(open)}${change === 0 ? '' : change > 0 ? ' · +1 gettone' : ' · −1 gettone'}`;
  }
  if (seat === knocker) return SPOKEN.knocks;
  if (said === null) return '';
  return barter?.seat === seat && barter.cards.length > 1 ? `cambia ${String(barter.cards.length)} carte` : SPOKEN[said];
}

function spot(view: AnyView, table: TableView, seat: number): HTMLElement {
  const { open } = entry(table.players, seat, 'player');
  const shown = make('div', `spot ${sideOf(view, seat)}`, '');
  shown.dataset.key = String(seat);
  shown.classList.toggle('beaten', table.result?.lowest.includes(seat) === true);
  if (open.length > 0 && seat !== view.you) {
    const row = make('span', 'shown', '');
    row.append(...open.map(face));
    shown.append(row);
  }
  const word = wordFor(table, seat);
  if (word !== '') {
    const said = make('span', 'word', word);
    said.classList.toggle('knock', table.result === null && seat === table.knocker);
    shown.append(said);
  }
  return shown;
}

function monteCard(id: number): HTMLElement {
  const shown = face(id);
  const chosen = isWanted(id);
  shown.role = 'button';
  shown.tabIndex = 0;
  shown.ariaPressed = String(chosen);
  shown.classList.toggle('picked', chosen);
  return shown;
}

function cardUnder({ target }: Event): number | null {
  const shown = target instanceof Element ? target.closest<HTMLElement>('.card') : null;
  return shown === null ? null : Number(shown.dataset.card);
}

export function wireMonte(): void {
  const monte = element('monte', HTMLElement);
  const chosen = (event: Event): void => {
    const id = cardUnder(event);
    if (id !== null) want(id);
  };
  monte.addEventListener('click', chosen);
  monte.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    chosen(event);
  });
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { monte, outcome, phase, players } = table;
  renew(element('stock', HTMLElement), [back()]);
  renew(element('monte', HTMLElement), outcome !== null ? [] : monte?.map(monteCard) ?? Array.from({ length: HAND }, back));
  element('left-over', HTMLElement).textContent = outcome !== null ? '' : phase === 'peek' && monte !== null ? 'il monte, lo vedi solo tu' : 'monte';
  renew(element('spots', HTMLElement), outcome === null ? players.map((_, seat) => spot(view, table, seat)) : []);
}
