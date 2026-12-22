import { isJoker } from '../../game/french.ts';
import { standing as stood } from '../french.ts';

export function standing(id: number, represents: number | null): HTMLSpanElement {
  return stood(id, isJoker(id) ? represents : null);
}
