import { atGame, kinOf, TITLES } from '../game/kin.ts';
import type { Size } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import { sizesOf } from '../game/seating.ts';
import { device } from './device.ts';
import { element, show } from './dom.ts';
import { callQueue, type Line } from './line.ts';
import { loyal, savedGrant, saveLoyal } from './memory.ts';
import type { Quest } from './searching.ts';
import { tell } from './visits.ts';

const PAIR: Size = 2;
const HOME_TONGUE = 'it';

const around = new Set<GameName>();
let lines: Line[] = [];
let told = false;

function curious(): boolean {
  return device().charCodeAt(0) % 2 === 0;
}

export function stopWatching(): void {
  for (const line of lines) line.close();
  lines = [];
  around.clear();
}

function watch(game: GameName, size: Size, changed: () => void): Line {
  return callQueue(game, () => ({ type: 'watch', session: savedGrant()?.session ?? null, size, device: device() }), heard => {
    if (heard.type !== 'around' && heard.type !== 'lost') return;
    if (heard.type === 'around' && heard.here) around.add(game);
    else around.delete(game);
    changed();
  });
}

export function watchKin({ game, size }: Quest, changed: () => void): void {
  if (size !== PAIR || loyal() || document.documentElement.lang !== HOME_TONGUE) return;
  told = false;
  lines = kinOf(game).filter(kin => sizesOf(kin).includes(size)).map(kin => watch(kin, size, changed));
}

export function proposed(): GameName | null {
  const [game] = around;
  if (game === undefined) return null;
  if (!told) tell('swap', curious() ? 'shown' : 'hidden');
  told = true;
  return curious() ? game : null;
}

export function showSwap(game: GameName, shown: boolean): void {
  element('stay', HTMLButtonElement).textContent = `voglio giocare ${atGame(TITLES[game])}`;
  element('seek', HTMLElement).classList.toggle('choosing', shown);
  for (const id of ['swap', 'stay']) show(id, shown);
}

export function wireSwapping(swapTo: (game: GameName) => void, stay: () => void): void {
  element('swap', HTMLButtonElement).addEventListener('click', () => {
    const game = proposed();
    if (game === null) throw new Error('there is no other game to swap to');
    tell('swap', 'taken');
    stopWatching();
    swapTo(game);
  });
  element('stay', HTMLButtonElement).addEventListener('click', () => {
    tell('swap', 'refused');
    saveLoyal();
    stopWatching();
    stay();
  });
}
