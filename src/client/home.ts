import { token } from '../game/random.ts';
import { isGame } from '../game/kin.ts';
import type { Level } from '../game/level.ts';
import { type Size, sizeOf } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import { element, show } from './dom.ts';
import { startTable } from './entering.ts';
import { openTable } from './link.ts';
import { savedName } from './memory.ts';
import { chosenName, ownName, wireNames } from './naming.ts';
import { page } from './page.ts';
import { savePlan } from './plan.ts';
import { lookFor } from './seeking.ts';
import { tell } from './visits.ts';

type Mode = 'friends' | 'ai' | 'search';

const MODES: readonly Mode[] = ['friends', 'ai', 'search'];

let mode: Mode = 'friends';

function step(shown: 'modes' | 'sizes'): void {
  for (const id of ['modes', 'sizes']) show(id, id === shown);
  show('daily', shown === 'modes');
}

function levelChosen(): Level {
  return page().leveled && element('medium', HTMLInputElement).checked ? 'medium' : 'easy';
}

function gameChosen({ dataset }: HTMLButtonElement): GameName {
  const name = document.querySelector<HTMLInputElement>('#variants :checked')?.value ?? dataset.game ?? '';
  if (!isGame(name)) throw new Error(`${name} is not a game`);
  return name;
}

function choose(game: GameName, size: Size): void {
  const name = mode === 'ai' ? ownName() : chosenName('player');
  if (name === null) return;
  tell('opened', `${mode} ${String(size)}`);
  if (mode === 'search') {
    lookFor(game, name, size);
    return;
  }
  const code = token();
  savePlan(code, { name, size, quick: page().lengths !== null && element('quick', HTMLInputElement).checked, bots: mode === 'ai' ? size - 1 : 0, level: levelChosen() });
  if (game === page().game) startTable(code);
  else openTable(game, code);
}

function sayLength(): void {
  const chosen = document.querySelector<HTMLInputElement>('#variants :checked')?.dataset.full;
  if (chosen !== undefined) element('full', HTMLSpanElement).textContent = chosen;
}

function wireVariants(): void {
  for (const variant of document.querySelectorAll('#variants input')) variant.addEventListener('change', sayLength);
  addEventListener('pageshow', sayLength);
}

export function wireHome(): void {
  wireNames();
  wireVariants();
  for (const chosen of MODES)
    element(chosen, HTMLButtonElement).addEventListener('click', () => {
      mode = chosen;
      element('player', HTMLInputElement).value ||= savedName() ?? '';
      show('player', chosen !== 'ai');
      if (page().lengths !== null) {
        show('lengths', chosen !== 'search');
        show('brisk', chosen === 'search');
      }
      if (page().leveled) show('levels', chosen === 'ai');
      step('sizes');
    });
  element('back', HTMLButtonElement).addEventListener('click', () => { step('modes'); });
  element('sizes', HTMLFormElement).addEventListener('submit', event => { event.preventDefault(); });
  for (const button of document.querySelectorAll<HTMLButtonElement>('#sizes .size')) button.addEventListener('click', () => { choose(gameChosen(button), sizeOf(button.value)); });
}

export function startTrial(): void {
  const [smallest] = document.querySelectorAll<HTMLButtonElement>('#sizes .size');
  if (smallest === undefined) throw new Error('the game has no sizes');
  mode = 'ai';
  choose(gameChosen(smallest), sizeOf(smallest.value));
}
