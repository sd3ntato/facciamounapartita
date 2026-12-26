import { type Friend, type Me, type Person, type Presence, PRESENCES, slugOf } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { write } from './asking.ts';
import { gameChoices } from './inviting.ts';
import { me, refreshMe } from './me.ts';
import { openSocial } from './opening.ts';
import { button, certain, onSubmit, personLink, quiet, say } from './parts.ts';
import { nothing } from './shapes.ts';

const SHOWN: Readonly<Record<Presence, string>> = { online: 'online', playing: 'in partita', away: 'non c’è' };

let inviting: string | null = null;

function change(path: 'friend' | 'block', name: string, wanted: boolean): () => Promise<void> {
  return async () => {
    await write(path, { slug: slugOf(name), wanted }, nothing);
    await refreshMe();
  };
}

function line(person: Person, ...acts: readonly HTMLElement[]): HTMLLIElement {
  const row = make('li', '', '');
  row.append(personLink(person), ...acts);
  return row;
}

function friendLine(friend: Friend, own: string): HTMLLIElement {
  const { name, presence } = friend;
  const invite = button('invita', 'invita un amico', () => {
    inviting = inviting === name ? null : name;
    paint(me());
  });
  invite.ariaExpanded = String(inviting === name);
  const row = line(friend, make('span', presence === 'online' ? 'online small' : 'grey small', SHOWN[presence]), ...presence === 'online' ? [invite] : [], quiet(certain('togli', 'togli un amico', change('friend', name, false))));
  if (inviting === name) row.append(gameChoices(name, own));
  return row;
}

function fill(id: string, rows: readonly HTMLLIElement[]): void {
  show(id, rows.length > 0);
  const list = element(id, HTMLElement).querySelector('ul');
  if (list === null) throw new Error(`#${id} has no list`);
  list.replaceChildren(...rows);
}

function paint(known: Me | null): void {
  const own = known?.profile ?? null;
  if (known === null || own === null) return;
  const sorted = [...known.friends].sort((one, other) => PRESENCES.indexOf(one.presence) - PRESENCES.indexOf(other.presence));
  show('alone', known.friends.length === 0);
  fill('asking', known.asking.map(person => line(person, button('accetta', 'accetta un amico', change('friend', person.name, true)), quiet(button('rifiuta', 'rifiuta un amico', change('friend', person.name, false))))));
  fill('friends', sorted.map(friend => friendLine(friend, own.name)));
  fill('asked', known.asked.map(person => line(person, quiet(button('annulla', 'annulla la richiesta', change('friend', person.name, false))))));
  fill('blocked', known.blocked.map(person => line(person, quiet(button('sblocca', 'sblocca', change('block', person.name, false))))));
}

onSubmit('adding', async () => {
  const field = element('added', HTMLInputElement);
  await change('friend', field.value.trim(), true)();
  field.value = '';
  say('fatto');
});
openSocial(paint);
