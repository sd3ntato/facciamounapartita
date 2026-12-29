import { NAME_RULE, validName } from '../game/naming.ts';
import type { Placed, Ranking } from '../ranking.ts';
import { send } from './channel.ts';
import { element, make, show } from './dom.ts';
import { savedGrant, savedName, saveName } from './memory.ts';
import { bondingWith, doorsFor, friendButton, resumeFriend } from './befriending.ts';
import { renew } from './renewing.ts';
import { me } from './social/me.ts';
import { personLink } from './social/parts.ts';

function whoOf({ name, avatar }: Placed, yours: boolean): HTMLElement {
  if (avatar === null) return make('span', '', yours ? `${name} (tu)` : name);
  const who = make('span', 'who', '');
  who.append(personLink({ name, avatar }), ...yours ? [make('span', '', '(tu)')] : []);
  return who;
}

function placeRows(one: Placed, yours: boolean): HTMLLIElement[] {
  const { place, name, avatar, own, other } = one;
  const bonding = avatar === null || yours ? 'self' : bondingWith(name);
  const line = make('li', yours ? 'yours' : '', '');
  line.dataset.key = `${avatar === null ? 'written' : 'profile'} ${name}`;
  line.append(make('span', '', String(place)), whoOf(one, yours), make('b', '', `${String(own)} a ${String(other)}`), ...bonding === 'none' || bonding === 'made' ? [friendButton(name)] : []);
  const doors = bonding === 'none' ? doorsFor(name) : null;
  return doors === null ? [line] : [line, doors];
}

function renderBest(best: readonly Placed[], seated: boolean): void {
  resumeFriend(best.filter(({ avatar }) => avatar !== null).map(({ name }) => name));
  const list = element('best', HTMLOListElement);
  const held = document.activeElement?.closest<HTMLElement>('#best li')?.dataset.key;
  renew(list, best.flatMap(one => placeRows(one, seated && one.yours)));
  list.classList.toggle('friendly', list.querySelector('.befriend') !== null);
  if (held !== undefined && !list.contains(document.activeElement)) list.querySelector<HTMLElement>(`[data-key="${CSS.escape(held)}"] .befriend`)?.focus();
}

function renderSignature({ name, best }: Ranking): void {
  const profile = me()?.profile ?? null;
  const vouched = best.some(({ yours, name, avatar }) => avatar !== null && (yours || name === profile?.name));
  show('signature', profile === null ? name === null : !vouched);
  for (const id of ['signing-as', 'signing', 'signed']) show(id, profile === null);
  show('vouch', profile !== null);
  element('vouch', HTMLButtonElement).textContent = profile === null ? '' : `compari come ${profile.name}`;
}

export function placed(place: number, players: number): string {
  return players === 1 ? 'per ora sei l’unico' : `${String(place)}° su ${String(players)}`;
}

export function renderRanking(ranking: Ranking | null, seated: boolean): void {
  show('ranking', ranking !== null);
  if (ranking === null) return;
  element('reached', HTMLParagraphElement).textContent = `${String(ranking.own)} a ${String(ranking.other)}`;
  renderBest(ranking.best, seated);
  show('best', ranking.best.length > 0);
  if (seated) renderSignature(ranking);
  else show('signature', false);
  element('placed', HTMLParagraphElement).textContent = seated ? `${placed(ranking.place, ranking.players)} · domani carte nuove` : 'domani carte nuove';
}

export function unsigned(text: string): void {
  element('unsigned', HTMLParagraphElement).textContent = text;
}

export function wireSignature(): void {
  const field = element('signing', HTMLInputElement);
  field.value = savedName() ?? '';
  field.addEventListener('input', () => {
    field.setCustomValidity('');
    unsigned('');
  });
  element('signature', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    const name = field.value.trim();
    field.setCustomValidity(validName(name) ? '' : NAME_RULE);
    if (field.reportValidity() && send({ type: 'sign', name, session: null })) saveName(name);
  });
  element('vouch', HTMLButtonElement).addEventListener('click', () => {
    unsigned('');
    send({ type: 'sign', name: null, session: savedGrant()?.session ?? null });
  });
}
