import { GIVEN } from '../../peppa/moves.ts';
import { answer } from '../answering.ts';
import type { Handing } from '../handing.ts';
import { mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';
import { towards } from './tables.ts';

export function giving(): Handing | null {
  const shown = shownTable();
  const table = shown === null || !mine() ? null : tableOf('peppa-tencia', shown);
  return table?.phase === 'give' ? { count: GIVEN, ready: `passo ${towards(table)}`, barred: () => null, give: cards => { answer({ type: 'give', cards }); } } : null;
}
