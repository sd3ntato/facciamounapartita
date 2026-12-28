import type { Advice, Naming } from '../game/advice.ts';
import { suggestedBy, worded } from '../scala40/advise.ts';
import type { TableView } from '../scala40/table.ts';
import { decide, nextPlay } from './decide.ts';

export function advise(table: TableView, seat: number, naming: Naming): Advice {
  return worded(suggestedBy({ decide, nextPlay }, table, seat), table, naming);
}
