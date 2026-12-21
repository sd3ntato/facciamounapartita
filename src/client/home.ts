import { token } from '../game/random.ts';
import { type Size, SIZES } from '../game/room.ts';
import { element, show } from './dom.ts';
import { openTable } from './link.ts';
import { saveName, savedName } from './memory.ts';
import { savePlan } from './plan.ts';
import { search, stopSearching } from './searching.ts';

type Mode = 'friends' | 'ai' | 'search';

const MODES: readonly Mode[] = ['friends', 'ai', 'search'];

let mode: Mode = 'friends';

function step(shown: 'modes' | 'sizes' | 'searching'): void {
  for (const id of ['modes', 'sizes', 'searching']) show(id, id === shown);
}

function sizeOf(value: string): Size {
  const found = SIZES.find(size => String(size) === value);
  if (found === undefined) throw new Error(`${value} is not a table size`);
  return found;
}

function choose(size: Size): void {
  const name = element('player', HTMLInputElement).value.trim();
  saveName(name);
  if (mode === 'search') {
    step('searching');
    search(name, size);
    return;
  }
  const code = token();
  savePlan(code, { size, bots: mode === 'ai' ? size - 1 : 0 });
  openTable(code);
}

export function wireHome(): void {
  for (const chosen of MODES)
    element(chosen, HTMLButtonElement).addEventListener('click', () => {
      mode = chosen;
      const player = element('player', HTMLInputElement);
      player.value ||= savedName() ?? '';
      player.disabled = player.value !== '';
      player.hidden = player.disabled;
      step('sizes');
    });
  element('back', HTMLButtonElement).addEventListener('click', () => { step('modes'); });
  element('stop', HTMLButtonElement).addEventListener('click', () => {
    stopSearching();
    step('sizes');
  });
  element('sizes', HTMLFormElement).addEventListener('submit', event => {
    event.preventDefault();
    if (event.submitter instanceof HTMLButtonElement) choose(sizeOf(event.submitter.value));
  });
}
