import type { Thrown } from '../../game/trick.ts';
import type { TrickTable } from './tables.ts';

export interface Changes {
  readonly thrown: readonly Thrown[];
  readonly taker: number | null;
  readonly drawn: readonly number[];
}

const REDEALT: readonly TrickTable['phase'][] = ['passed', 'settled'];
const NOTHING: Changes = { thrown: [], taker: null, drawn: [] };

export function changes(old: TrickTable | null, now: TrickTable | null): Changes {
  if (old === null || now === null || old.outcome !== null) return NOTHING;
  const taker = old.phase === 'taken' && now.phase !== 'taken' ? old.taker : null;
  const seats = now.players.length;
  const order = Array.from({ length: seats }, (_, step) => ((taker ?? 0) + step) % seats);
  return {
    thrown: now.trick.filter(({ card }) => !old.trick.some(lying => lying.card === card)),
    taker,
    drawn: taker === null ? [] : order.filter(seat => (now.players[seat]?.cards ?? 0) > (old.players[seat]?.cards ?? 0)),
  };
}

export function dealt(old: TrickTable | null, now: TrickTable | null): boolean {
  if (now === null || (old?.outcome === null && !REDEALT.includes(old.phase))) return false;
  if (now.game === 'bestia') return now.phase === 'speak' && now.players.every(({ standing }) => standing === 'waiting');
  if (now.game === 'marafone') return now.phase === 'name';
  if (now.game === 'tarocchino') return now.phase === 'bury';
  if (now.game === 'peppa-tencia' && now.phase === 'give') return true;
  if (now.game === 'belote') return now.phase === 'accept' && now.passes === 0;
  if (now.game === 'terziglio-bolognese') return now.phase === 'call' && now.players.every(({ said }) => said === null);
  if ('best' in now) return now.phase === 'call' && now.best === null && now.players.every(({ passed }) => !passed);
  return now.phase === 'play' && now.trick.length === 0 && now.players.every(({ tricks }) => tricks === 0);
}
