import { NAME_RULE, validName } from '../game/naming.ts';
import type { Placed, Ranking } from '../ranking.ts';
import { send } from './channel.ts';
import { element, make, show } from './dom.ts';
import { savedName, saveName } from './memory.ts';

function placeRow({ place, name, own, other }: Placed, yours: boolean): HTMLLIElement {
  const line = make('li', yours ? 'yours' : '', '');
  line.append(make('span', '', String(place)), make('span', '', yours ? `${name} (tu)` : name), make('b', '', `${String(own)} a ${String(other)}`));
  return line;
}

export function placed(place: number, players: number): string {
  return players === 1 ? 'per ora sei l’unico' : `${String(place)}° su ${String(players)}`;
}

export function renderRanking(ranking: Ranking | null, seated: boolean): void {
  show('ranking', ranking !== null);
  if (ranking === null) return;
  element('reached', HTMLParagraphElement).textContent = `${String(ranking.own)} a ${String(ranking.other)}`;
  element('best', HTMLOListElement).replaceChildren(...ranking.best.map(one => placeRow(one, seated && one.yours)));
  show('best', ranking.best.length > 0);
  show('signature', seated && ranking.name === null);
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
