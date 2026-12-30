import { entry } from '../../game/errors.ts';
import { pointsOf } from '../../seven/points.ts';
import type { Result } from '../../seven/state.ts';
import type { TableView } from '../../seven/table.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { seatName, seatStatus } from '../seat.ts';

function gained(view: AnyView, { changes }: Result, dealer: number): string {
  const seat = view.you ?? dealer;
  const change = entry(changes, seat, 'change');
  const own = view.you !== null;
  if (change === 0) return own ? 'non vinci e non perdi' : 'il banco non vince e non perde';
  const verb = change > 0 ? (own ? 'vinci' : 'il banco vince') : (own ? 'perdi' : 'il banco perde');
  return `${verb} ${amountOf(Math.abs(change))}`;
}

function settled(view: AnyView, result: Result, dealer: number): string {
  const { heir } = result;
  const passing = heir === null ? '' : heir === view.you ? ', e prendi il banco' : `, ${seatName(view, heir)} prende il banco`;
  return `${gained(view, result, dealer)}${passing}`;
}

export function note(view: AnyView, { phase, result, dealer, turn, hand }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (result !== null) return settled(view, result, dealer);
  if (turn !== view.you) return `tocca a ${seatStatus(view, turn)}`;
  if (phase === 'stake') return 'tocca a te: quanto punti?';
  return `${phase === 'bank' ? 'hai il banco' : 'tocca a te'}: hai ${pointsOf(hand ?? [])}`;
}
