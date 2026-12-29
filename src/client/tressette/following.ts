import { playable } from '../../tressette/cards.ts';
import { ledIn, mustFollow } from '../../tressette/play.ts';
import type { TableView } from '../../tressette/table.ts';

type Owing = Pick<TableView, 'hand' | 'trick'>;

export function barring({ hand, trick }: Owing, id: number): string | null {
  return playable(hand ?? [], ledIn(trick)).includes(id) ? null : mustFollow(hand ?? [], trick);
}

export function ownTurn({ hand, trick }: Owing): string {
  return mustFollow(hand ?? [], trick)?.replace('devi rispondere', 'rispondi') ?? 'gioca una carta';
}
