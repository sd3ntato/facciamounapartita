import { refuse } from '../game/errors.ts';
import { LONGEST_NAME } from '../game/naming.ts';
import type { Here, Order, PartyView, Room, Rules } from './party.ts';

type Staying<A> = Exclude<Order<A>, { readonly type: 'join' | 'resume' | 'live' }>;

export function emptyRoom<G, A, S>(rules: Rules<G, A, S>): Room<G> {
  return { guests: [], game: rules.begin() };
}

function distinct<G>({ guests }: Room<G>, wanted: string): string {
  const taken = new Set(guests.map(({ name }) => name.toLowerCase()));
  let name = wanted;
  for (let count = 2; taken.has(name.toLowerCase()); count += 1) name = `${wanted.slice(0, LONGEST_NAME - 3).trimEnd()} ${String(count)}`;
  return name;
}

export function joined<G, A, S>(rules: Rules<G, A, S>, room: Room<G>, name: string, token: string): Room<G> {
  refuse(room.guests.length >= rules.most, `qui ci si sta in ${String(rules.most)}, siete già tutti`);
  return { guests: [...room.guests, { name: distinct(room, name), token }], game: rules.seated(room.game) };
}

function without<G, A, S>(rules: Rules<G, A, S>, room: Room<G>, seat: number): Room<G> {
  return { guests: room.guests.filter((_, index) => index !== seat), game: rules.left(room.game, seat) };
}

export function ordered<G, A, S>(rules: Rules<G, A, S>, room: Room<G>, seat: number, order: Staying<A>, online: ReadonlySet<number>): Room<G> {
  if (order.type === 'leave') return without(rules, room, seat);
  if (order.type === 'act') {
    const here: Here = { guests: room.guests, online };
    return { ...room, game: rules.act(room.game, seat, order.act, here) };
  }
  refuse(!rules.leads(room.game, seat), 'non puoi togliere nessuno');
  const gone = room.guests.findIndex(({ name }) => name === order.name);
  refuse(gone < 0, 'non c’è più');
  refuse(online.has(gone), 'è ancora qui');
  return without(rules, room, gone);
}

export function partyView<G, A, S>(rules: Rules<G, A, S>, { guests, game }: Room<G>, you: number | null, online: ReadonlySet<number>): PartyView<S> {
  return { guests: guests.map(({ name }, seat) => ({ name, online: online.has(seat) })), you, state: rules.show(game, you) };
}
