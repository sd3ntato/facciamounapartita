import { extendMeld, makeMeld } from '../../burraco/meld.ts';
import type { TableView } from '../../burraco/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { laying, ownMelds } from './laying.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'over') return 'partita finita';
  if (table.phase === 'scored') return 'mano finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca o prendi gli scarti';
  const { chosen } = laying;
  if (chosen.length === 0) return 'scegli le carte, poi tocca dove metterle';
  const joining = ownMelds(table).some(meld => extendMeld(meld, chosen) !== null);
  if (chosen.length === 1) return joining ? 'tocca la combinazione, o gli scarti' : 'tocca gli scarti per scartarla';
  if (makeMeld(chosen) !== null) return 'tocca il tavolo per calarle';
  return joining ? 'tocca la combinazione per attaccarle' : 'queste carte non stanno insieme';
}
