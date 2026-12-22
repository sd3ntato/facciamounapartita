import { store } from '../store.ts';
import type { Target } from '../target.ts';
import { current } from './laying.ts';
import { welcome } from './magnet.ts';

export function welcomed(index: number, id: number): Target | null {
  const table = current();
  const you = store.view?.you ?? null;
  const laid = table?.melds[index];
  if (table === null || you === null || laid === undefined || table.players[you]?.opened !== true) return null;
  const kind = welcome(laid, id);
  return kind === null ? null : { kind, index };
}
