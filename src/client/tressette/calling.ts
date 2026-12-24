import { suitName } from '../../game/neapolitan.ts';
import type { Call } from '../../tressette/calls.ts';
import type { Called } from '../../tressette/state.ts';
import type { TableView } from '../../tressette/table.ts';

const HOW_MANY = new Map([[3, 'tre'], [4, 'quattro']]);
const NAMES = new Map([[1, 'assi'], [2, 'due'], [3, 'tre']]);

export function described(call: Call): string {
  if (call.kind === 'napoletana') return `napoletana a ${suitName(call.suit)}`;
  const alike = `${HOW_MANY.get(call.points) ?? String(call.points)} ${NAMES.get(call.rank) ?? String(call.rank)}`;
  return call.missing === null ? alike : `${alike} senza ${suitName(call.missing)}`;
}

function same(one: Called, other: Called): boolean {
  return one.seat === other.seat && described(one.call) === described(other.call);
}

export function newCalls(old: TableView | null, now: TableView | null): Called[] {
  if (old === null || now === null) return [];
  const before = old.phase === 'taken' && now.phase !== 'taken' ? [] : old.calls;
  return now.calls.filter(called => !before.some(other => same(called, other)));
}
