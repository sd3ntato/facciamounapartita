import { present } from '../game/errors.ts';
import { slugOf } from '../social.ts';
import { element, make } from './dom.ts';
import { tableCode } from './link.ts';
import { savedGrant, saveLeft } from './memory.ts';
import { reason, write } from './social/asking.ts';
import { awaitedFriend, awaitFriend, forgetFriend } from './social/awaited.ts';
import { goToGoogle } from './social/google.ts';
import { me, refreshMe } from './social/me.ts';
import { linked } from './social/parts.ts';
import { nothing } from './social/shapes.ts';
import { changed } from './store.ts';

const ADD = 'aggiungi agli amici';

export type Bonding = 'self' | 'blocked' | 'none' | 'made';

let opened: string | null = null;
let asking: string | null = null;

export function bondingWith(name: string): Bonding {
  const known = me();
  if (known?.profile?.name === name) return 'self';
  if (known?.blocked.some(person => person.name === name) === true) return 'blocked';
  return [known?.friends, known?.asked].some(people => people?.some(person => person.name === name)) ? 'made' : 'none';
}

function tell(text: string): void {
  element('befriended', HTMLParagraphElement).textContent = text;
}

function unready(): boolean {
  return savedGrant() === null || me()?.profile === null;
}

async function request(name: string): Promise<void> {
  await write('friend', { slug: slugOf(name), wanted: true }, nothing);
  await refreshMe();
}

function befriend(name: string): void {
  if (asking !== null) return;
  asking = name;
  opened = null;
  tell('');
  request(name).then(() => { tell(me()?.friends.some(friend => friend.name === name) === true ? `tu e ${name} siete amici` : `richiesta mandata a ${name}`); }).catch(async (error: unknown) => {
    if (savedGrant() === null) await refreshMe();
    if (unready()) opened = name;
    else tell(reason(error));
  }).finally(() => {
    asking = null;
    changed();
  });
  changed();
}

function leaving(name: string): void {
  awaitFriend({ name, code: present(tableCode(), 'non sei a un tavolo') });
  saveLeft(`${location.pathname}${location.hash}`);
}

export function resumeFriend(names: readonly string[]): void {
  const awaited = awaitedFriend();
  if (awaited?.code !== tableCode() || me() === null) return;
  forgetFriend();
  if (unready() && names.includes(awaited.name)) opened = awaited.name;
  else if (unready()) tell(`${awaited.name} non è più tra i primi`);
  else if (bondingWith(awaited.name) === 'none') befriend(awaited.name);
}

export function friendButton(name: string): HTMLButtonElement {
  const button = make('button', 'befriend', '');
  const made = bondingWith(name) === 'made';
  button.type = 'button';
  button.dataset.label = ADD;
  button.ariaDisabled = String(made || asking !== null);
  button.classList.toggle('made', made);
  button.ariaLabel = made ? `${name}: già fatto` : `aggiungi ${name} agli amici`;
  if (!made) button.title = ADD;
  if (unready()) button.ariaExpanded = String(opened === name);
  button.addEventListener('click', () => {
    if (bondingWith(name) === 'made') return;
    if (!unready()) {
      befriend(name);
      return;
    }
    opened = opened === name ? null : name;
    changed();
  });
  return button;
}

function door(text: string, href: string, name: string): HTMLAnchorElement {
  const link = linked(text, href);
  link.addEventListener('click', () => { leaving(name); });
  return link;
}

export function doorsFor(name: string): HTMLLIElement | null {
  if (opened !== name || !unready()) return null;
  const doors = make('li', 'doors small', '');
  doors.dataset.key = `doors ${name}`;
  if (savedGrant() !== null) {
    const naming = door('scegli un nome', '/profilo', name);
    naming.className = 'button';
    doors.append(make('p', '', `per aggiungere ${name} agli amici ti serve un nome`), naming);
    return doors;
  }
  const google = make('button', '', 'accedi con Google');
  google.type = 'button';
  google.dataset.label = 'accedi con Google';
  google.addEventListener('click', () => {
    leaving(name);
    goToGoogle();
  });
  doors.append(make('p', '', `per aggiungere ${name} agli amici serve un account`), google, door('con username e password', '/accedi', name));
  return doors;
}
