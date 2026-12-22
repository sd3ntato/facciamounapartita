import { makeMeld, swapJoker } from '../../scala40/combine.ts';
import { meldPoints } from '../../scala40/meld.ts';
import { send } from '../channel.ts';
import { laying } from '../laying/laying.ts';
import type { Drop } from '../laying/staging.ts';
import { current, holdingTaken } from './laying.ts';

export function stagedPoints(): number {
  return laying.staged.reduce((total, group) => {
    const laid = makeMeld(group.cards);
    return total + (laid === null ? 0 : meldPoints(laid));
  }, 0);
}

function onJoker(id: number, index: number): void {
  const laid = current()?.melds[index];
  if (laid === undefined) throw new Error(`meld ${String(index)} is not on the table`);
  if (swapJoker(laid, id) === null) send({ type: 'attach', meld: index, cards: [id] });
  else send({ type: 'swap', meld: index, card: id });
}

function throwAway(id: number): void {
  const table = current();
  if (table !== null && holdingTaken(table) && table.taken === id) send({ type: 'undo' });
  else send({ type: 'discard', card: id });
}

export function act(id: number, target: Drop): void {
  if (target.kind === 'meld') send({ type: 'attach', meld: target.index, cards: [id] });
  if (target.kind === 'joker') onJoker(id, target.index);
  if (target.kind === 'pile') throwAway(id);
}
