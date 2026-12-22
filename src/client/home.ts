import { token } from '../game/random.ts';
import { type Size, SIZES } from '../game/room.ts';
import { element, show } from './dom.ts';
import { openTable } from './link.ts';
import { savedName } from './memory.ts';
import { chosenName, wireNames } from './naming.ts';
import { page } from './page.ts';
import { savePlan } from './plan.ts';
import { search, stopSearching } from './searching.ts';
import { tell } from './visits.ts';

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
  const name = chosenName('player');
  if (name === null) return;
  tell('opened', `${mode} ${String(size)}`);
  if (mode === 'search') {
    step('searching');
    search(name, size);
    return;
  }
  const code = token();
  savePlan(code, { size, quick: page().lengths !== null && element('quick', HTMLInputElement).checked, bots: mode === 'ai' ? size - 1 : 0 });
  openTable(code);
}

export function wireHome(): void {
  wireNames();
  for (const chosen of MODES)
    element(chosen, HTMLButtonElement).addEventListener('click', () => {
      mode = chosen;
      element('player', HTMLInputElement).value ||= savedName() ?? '';
      if (page().lengths !== null) {
        show('lengths', chosen !== 'search');
        show('brisk', chosen === 'search');
      }
      step('sizes');
    });
  element('back', HTMLButtonElement).addEventListener('click', () => { step('modes'); });
  element('stop', HTMLButtonElement).addEventListener('click', () => {
    stopSearching();
    step('sizes');
  });
  element('sizes', HTMLFormElement).addEventListener('submit', event => { event.preventDefault(); });
  for (const button of document.querySelectorAll<HTMLButtonElement>('#sizes .size')) button.addEventListener('click', () => { choose(sizeOf(button.value)); });
}
