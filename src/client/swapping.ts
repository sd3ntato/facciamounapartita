import { KIN, TITLES } from '../game/kin.ts';
import type { Size } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import { device } from './device.ts';
import { element, show } from './dom.ts';
import { callQueue, type Line } from './line.ts';
import { loyal, saveLoyal } from './memory.ts';
import { page } from './page.ts';
import { tell } from './visits.ts';

const PAIR: Size = 2;

let line: Line | null = null;
let around = false;
let told = false;

function curious(): boolean {
  return device().charCodeAt(0) % 2 === 0;
}

export function stopWatching(): void {
  line?.close();
  line = null;
  around = false;
}

export function watchKin(size: Size, changed: () => void): void {
  if (size !== PAIR || loyal()) return;
  told = false;
  line = callQueue(KIN[page().game], () => ({ type: 'watch', size, device: device() }), heard => {
    if (heard.type !== 'around' && heard.type !== 'lost') return;
    around = heard.type === 'around' && heard.here;
    changed();
  });
}

export function proposing(): boolean {
  if (!around) return false;
  if (!told) tell('swap', curious() ? 'shown' : 'hidden');
  told = true;
  return curious();
}

export function showSwap(shown: boolean): void {
  element('seek', HTMLElement).classList.toggle('choosing', shown);
  for (const id of ['swap', 'stay']) show(id, shown);
}

export function wireSwapping(swap: (game: GameName) => void, stay: () => void): void {
  const { game } = page();
  element('stay', HTMLButtonElement).textContent = `voglio giocare a ${TITLES[game]}`;
  element('swap', HTMLButtonElement).addEventListener('click', () => {
    tell('swap', 'taken');
    stopWatching();
    swap(KIN[game]);
  });
  element('stay', HTMLButtonElement).addEventListener('click', () => {
    tell('swap', 'refused');
    saveLoyal();
    stopWatching();
    stay();
  });
}
