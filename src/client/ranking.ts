import { NAME_RULE, validName } from '../game/naming.ts';
import type { Placed, Ranking, Today } from '../ranking.ts';
import { send } from './channel.ts';
import { element, make, show } from './dom.ts';
import { savedName, saveName } from './memory.ts';
import { bondingWith, doorsFor, friendButton, resumeFriend } from './befriending.ts';
import { modal } from './modal.ts';
import { renew } from './renewing.ts';
import type { Finish } from './shapes.ts';
import { me } from './social/me.ts';
import { personLink } from './social/parts.ts';

function whoOf({ name, avatar }: Placed, yours: boolean): HTMLElement {
  if (avatar === null) return make('span', '', yours ? `${name} (tu)` : name);
  const who = make('span', 'who', '');
  who.append(personLink({ name, avatar }), ...yours ? [make('span', '', '(tu)')] : []);
  return who;
}

function lineOf(one: Placed, yours: boolean): HTMLLIElement {
  const { place, name, avatar, own, other } = one;
  const line = make('li', yours ? 'yours' : '', '');
  line.dataset.key = `${avatar === null ? 'written' : 'profile'} ${name}`;
  line.append(make('span', '', String(place)), whoOf(one, yours), make('b', '', `${String(own)} a ${String(other)}`));
  return line;
}

function placeRows(one: Placed, yours: boolean): HTMLLIElement[] {
  const { name, avatar } = one;
  const bonding = avatar === null || yours ? 'self' : bondingWith(name);
  const line = lineOf(one, yours);
  if (bonding === 'none' || bonding === 'made') line.append(friendButton(name));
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

export function placed(place: number, players: number): string {
  return players === 1 ? 'per ora sei l’unico' : `${String(place)}° su ${String(players)}`;
}

export function renderRanking(ranking: Ranking | null, seated: boolean): void {
  show('ranking', ranking !== null);
  if (ranking === null) return;
  element('reached', HTMLParagraphElement).textContent = `${String(ranking.own)} a ${String(ranking.other)}`;
  renderBest(ranking.best, seated);
  show('best', ranking.best.length > 0);
  show('signature', seated && ranking.name === null && (me()?.profile ?? null) === null);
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
    if (field.reportValidity() && send({ type: 'sign', name })) saveName(name);
  });
}

function ownAmong({ best, place }: Today, { own, other }: Finish): Placed | undefined {
  const known = me()?.profile?.name;
  return best.find(one => one.place === place && one.own === own && one.other === other && one.name === (one.avatar === null ? savedName() : known));
}

export function standings(): (today: Today, finish: Finish) => void {
  const reached = make('p', 'reached', '');
  const list = make('ol', 'best', '');
  const note = make('p', 'quiet small', '');
  const dialog = modal('standings', 'sfida del giorno', 'chiudi la classifica', [reached, list, note]);
  return (today, finish) => {
    const { best, place, players } = today;
    if (place === null) throw new Error('a finished challenge has no place');
    const yours = ownAmong(today, finish);
    reached.textContent = `${String(finish.own)} a ${String(finish.other)}`;
    list.replaceChildren(...best.map(one => lineOf(one, one === yours)));
    list.hidden = best.length === 0;
    note.textContent = `${placed(place, players)} · domani carte nuove`;
    dialog.showModal();
  };
}
