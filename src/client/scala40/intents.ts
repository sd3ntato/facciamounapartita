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

function onJoker(id: number, index: number): boolean {
  const laid = current()?.melds[index];
  if (laid === undefined) throw new Error(`meld ${String(index)} is not on the table`);
  return send(swapJoker(laid, id) === null ? { type: 'attach', meld: index, cards: [id] } : { type: 'swap', meld: index, card: id });
}

function throwAway(id: number): boolean {
  const table = current();
  return send(table !== null && holdingTaken(table) && table.taken === id ? { type: 'undo' } : { type: 'discard', card: id });
}

export function act(id: number, target: Drop): boolean {
  if (target.kind === 'joker') return onJoker(id, target.index);
  return target.kind === 'pile' ? throwAway(id) : send({ type: 'attach', meld: target.index, cards: [id] });
}
