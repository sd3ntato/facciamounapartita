import { refuse } from './errors.ts';

export interface Holder {
  hand: number[];
}

export function remove(player: Holder, ids: readonly number[]): void {
  refuse(ids.length === 0, 'scegli almeno una carta');
  refuse(new Set(ids).size !== ids.length, 'hai scelto la stessa carta due volte');
  refuse(ids.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(id => !ids.includes(id));
}

export function keepOne(player: Holder): void {
  refuse(player.hand.length === 0, 'devi tenere una carta da scartare');
}
