import { NAME_RULE, validName } from '../game/naming.ts';
import { element } from './dom.ts';
import { savedName, saveName } from './memory.ts';

const NAMELESS = 'Ospite';
const FIELDS = ['name', 'player'];

export function chosenName(id: string): string | null {
  const input = element(id, HTMLInputElement);
  const name = input.value.trim();
  input.setCustomValidity(validName(name) ? '' : NAME_RULE);
  if (!input.reportValidity()) return null;
  for (const other of FIELDS) element(other, HTMLInputElement).value = name;
  saveName(name);
  return name;
}

export function ownName(): string {
  const written = element('player', HTMLInputElement).value.trim();
  const name = written === '' ? savedName() ?? '' : written;
  return validName(name) ? name : NAMELESS;
}

export function wireNames(): void {
  for (const id of FIELDS) {
    const input = element(id, HTMLInputElement);
    input.addEventListener('input', () => { input.setCustomValidity(''); });
  }
}
