import { entry } from '../game/errors.ts';
import type { View } from '../views.ts';
import type { Arrival } from './arrival.ts';
import type { Departure } from './departure.ts';
import { element } from './dom.ts';
import type { Cue } from './cues.ts';
import { FLIGHT, launch } from './motion.ts';
import { sound } from './sounds.ts';

const STAGGER = 160;

function fanOf(seat: number): string {
  return `.seats [data-seat="${String(seat)}"] .back:last-child`;
}

function measured(selector: string): DOMRect {
  const found = document.querySelector(selector);
  if (found === null) throw new Error(`${selector} is not on the table`);
  return found.getBoundingClientRect();
}

export function land({ seat, from, card }: Arrival, view: View): void {
  const landed = seat === view.you ? `#hand [data-card="${String(card)}"]` : fanOf(seat);
  const source = element(from, HTMLElement).firstElementChild;
  if (source === null) throw new Error(`the ${from} shows no card`);
  launch(landed, source.getBoundingClientRect(), 0);
}

function landing(count: number): number {
  return count === 0 ? 0 : (count - 1) * STAGGER + FLIGHT;
}

export function landings(leaving: readonly Departure[], heard: readonly Cue[]): () => void {
  const sources = leaving.map(({ seat }) => measured(fanOf(seat)));
  return () => {
    leaving.forEach(({ card, to }, index) => {
      launch(`#${to} [data-card="${String(card)}"]`, entry(sources, index, 'card source'), index * STAGGER);
      sound([to === 'pile' ? 'discard' : 'meld'], index * STAGGER + FLIGHT);
    });
    const rest = leaving.length === 0 ? heard : heard.filter(cue => cue !== 'meld' && cue !== 'discard');
    sound(rest, landing(leaving.length));
  };
}
