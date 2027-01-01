import { openingAt } from '../../canasta/score.ts';
import type { TableView } from '../../canasta/table.ts';
import { entry } from '../../game/errors.ts';
import { meldsOf, sideOf } from '../../game/sides.ts';
import type { AnyView } from '../../views.ts';
import { scattered } from '../laying/scattered.ts';
import { laidSituation } from '../laying/situation.ts';
import { ownSeat } from '../review/situation.ts';

export function situation(view: AnyView, table: TableView): string {
  const { frozen, phase, pile, sides } = table;
  const own = sideOf(ownSeat(view));
  const opened = meldsOf(table, own).length > 0 ? null : `Non hai ancora aperto: servono ${String(openingAt(entry(sides, own, 'side').score))} punti.`;
  return laidSituation(view, table, scattered(phase, pile), frozen ? 'Il pozzo è congelato.' : null, opened);
}
