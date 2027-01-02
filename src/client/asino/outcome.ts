import type { TableView } from '../../asino/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { face } from '../face.ts';
import { seatName } from '../seat.ts';
import { LOSER } from './names.ts';

export function renderOutcome(view: AnyView, { game, outcome, players, ready, left, removed }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { winners, loser } = outcome;
  renderCounts(view, seats => [row('carte in mano', seats.map(seat => String(entry(players, seat, 'player').cards)))]);
  const [own, other] = LOSER[game];
  const title = loser === view.you ? own : `${seatName(view, loser)} ${other}`;
  renderEnding(view, { title, detail: game === 'asino' ? 'la carta rimasta e quella tolta all’inizio' : 'la carta rimasta' }, { winners, points: players.map(({ cards }) => cards) }, ready);
  const kept = make('span', 'kept', '');
  kept.append(...[left, removed].filter(card => card !== null).map(face));
  element('ended', HTMLParagraphElement).append(kept);
}
