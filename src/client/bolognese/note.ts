import { BURIED } from '../../bolognese/calling.ts';
import type { TableView } from '../../bolognese/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { ownTurn } from '../tarocchino/deck.ts';
import { note as playing } from '../trick/note.ts';

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, best } = table;
  switch (phase) {
    case 'passed': return 'passano tutti, si ridanno le carte';
    case 'call': return playing(view, table, best === null ? 'gioca da solo o passa' : 'va bene, o fai di tuo?');
    case 'bury': return turn === view.you ? `il pozzo è tuo: scarta ${String(BURIED)} carte` : `${seatStatus(view, turn)} prende il pozzo e scarta`;
    default: return playing(view, table, ownTurn(table));
  }
}
