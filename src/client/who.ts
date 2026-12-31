import type { Placed } from '../ranking.ts';
import { make } from './dom.ts';
import { personLink } from './social/parts.ts';

export function whoOf({ name, avatar }: Pick<Placed, 'name' | 'avatar'>, yours: boolean): HTMLElement {
  if (avatar === null) return make('span', '', yours ? `${name} (tu)` : name);
  const who = make('span', 'who', '');
  who.append(personLink({ name, avatar }), ...yours ? [make('span', '', '(tu)')] : []);
  return who;
}
