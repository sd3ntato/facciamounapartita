import type { Contract } from '../../bolognese/moves.ts';
import { SPOKEN } from '../../bolognese/moves.ts';
import type { Said } from '../../bolognese/state.ts';
import type { TableView } from '../../bolognese/table.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { back } from '../face.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { bubble } from '../terziglio/board.ts';
import { renderPlayed } from '../trick/board.ts';

const ROLES: Readonly<Record<Contract, string>> = { asking: 'ha preso il pozzo', unaided: 'fa di suo' };
const OWN: Readonly<Record<Contract, string>> = { asking: 'hai preso il pozzo', unaided: 'fai di tuo' };

function worded(said: Said): string {
  return said === 'asking' || said === 'unaided' ? SPOKEN[said] : said;
}

export function renderBoard(view: AnyView, table: TableView): void {
  const { best, phase, players, stock } = table;
  const calling = phase === 'call' || phase === 'passed';
  renderPlayed(view, table);
  renew(element('stock', HTMLElement), [back()]);
  renew(element('monte', HTMLElement), calling ? Array.from({ length: stock }, back) : []);
  const own = best?.seat === view.you;
  element('needed', HTMLElement).textContent = calling || best === null ? '' : own ? 'giochi da solo' : `${seatName(view, best.seat)} gioca da solo`;
  element('role', HTMLElement).textContent = calling || best === null ? '' : (own ? OWN : ROLES)[best.contract];
  renew(element('offers', HTMLElement), calling ? players.flatMap(({ said }, seat) => (said === null ? [] : [bubble(view, seat, worded(said), best?.seat === seat)])) : []);
}
