import { LOWEST } from '../../chiamata/calling.ts';
import type { TableView } from '../../chiamata/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { note as playing } from '../trick/note.ts';

export function note(view: AnyView, table: TableView): string {
  const { best, phase, turn } = table;
  const own = turn === view.you;
  if (phase === 'passed') return 'passano tutti, si ridanno le carte';
  if (phase === 'name') return own ? 'hai vinto la chiamata: scegli il seme' : `${seatStatus(view, turn)} sceglie il seme`;
  if (phase === 'call') return playing(view, table, best?.rank === LOWEST ? 'sali o passa' : 'chiama o passa');
  return playing(view, table, 'gioca una carta');
}
