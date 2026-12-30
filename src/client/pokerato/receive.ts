import { potOf } from '../../pokerato/stakes.ts';
import type { TableView } from '../../pokerato/table.ts';
import type { AnyView } from '../../views.ts';
import { forgetAnswer } from '../answering.ts';
import { flying, staked } from '../betting/flying.ts';
import { pour, purse } from '../betting/pouring.ts';
import { closing } from '../closing.ts';
import { measured } from '../landing.ts';
import { waiting } from '../pacing.ts';
import { arrive as arriveLaid, handOut } from '../scala40/receive.ts';
import { sound } from '../sounds.ts';
import { viewOf } from '../tables.ts';
import { look } from './look.ts';

function tableIn(view: AnyView | null): TableView | null {
  return view === null ? null : viewOf('ramino-pokerato', view).table;
}

function begun(last: TableView | null, now: TableView): boolean {
  return last?.outcome !== null && now.phase === 'bet' && now.players.every(({ standing }) => standing === 'waiting');
}

function paying(old: TableView, { outcome }: TableView): (() => void) | null {
  const winner = outcome?.closer ?? null;
  if (old.outcome !== null || winner === null) return null;
  const pile = { amount: potOf(old.players), from: measured('#pot .chips'), to: purse(winner) };
  return () => { pour([pile]); };
}

export function arrive(shown: AnyView, last: AnyView | null, continuous: AnyView | null): () => void {
  const { you } = shown;
  const now = tableIn(shown);
  const old = tableIn(continuous);
  const laid = arriveLaid(shown, last, continuous);
  forgetAnswer();
  if (now === null) return laid;
  const fresh = begun(tableIn(last), now);
  const going = old?.outcome === null ? old : null;
  const pay = going === null ? null : paying(going, now);
  const bets = going === null ? null : flying(staked(going.players, now.phase === 'bet' ? now.players : going.players), 'chip');
  return () => {
    if (fresh) handOut(now, you);
    laid();
    bets?.();
    pay?.();
    if (continuous !== null && [now.phase, old?.phase].includes('bet')) sound(closing(look, old, now, you), waiting());
  };
}
