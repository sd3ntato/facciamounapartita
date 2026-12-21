import { NAME_RULE, validName } from '../game/naming.ts';
import { element } from './dom.ts';
import { saveName } from './memory.ts';

export function chosenName(id: string): string | null {
  const input = element(id, HTMLInputElement);
  const name = input.value.trim();
  input.setCustomValidity(validName(name) ? '' : NAME_RULE);
  if (!input.reportValidity()) return null;
  saveName(name);
  return name;
}

export function wireNames(): void {
  for (const id of ['name', 'player']) {
    const input = element(id, HTMLInputElement);
    input.addEventListener('input', () => { input.setCustomValidity(''); });
  }
}
