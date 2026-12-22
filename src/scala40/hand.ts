import { refuse } from '../game/errors.ts';
import type { Player } from './state.ts';

export function remove(player: Player, ids: readonly number[]): void {
  refuse(ids.length === 0, 'scegli almeno una carta');
  refuse(new Set(ids).size !== ids.length, 'hai scelto la stessa carta due volte');
  refuse(ids.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(id => !ids.includes(id));
}

export function keepOne(player: Player): void {
  refuse(player.hand.length === 0, 'devi tenere una carta da scartare');
}
