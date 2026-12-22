import { entry } from '../../game/errors.ts';
import { fanOf, measured } from '../landing.ts';
import { FLIGHT, launch } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import type { Cue } from '../cue.ts';
import type { Departure } from './departure.ts';

const STAGGER = 160;

function landing(count: number): number {
  return (count - 1) * STAGGER + FLIGHT;
}

function framed(leaving: readonly Departure[], wait: number): void {
  const flying = new Set(leaving.map(({ card }) => String(card)));
  const seen = new Set<string>();
  leaving.forEach(({ card, to }, index) => {
    const key = document.querySelector(`#${to} [data-card="${String(card)}"]`)?.closest<HTMLElement>('[data-key]')?.dataset.key;
    if (key === undefined || seen.has(key)) return;
    seen.add(key);
    const cards = [...document.querySelectorAll<HTMLElement>(`#area [data-key="${key}"] [data-card]`)];
    if (cards.every(shown => flying.has(shown.dataset.card ?? ''))) launch(`#area [data-key="${key}"]`, null, wait + index * STAGGER);
  });
}

export function landings(leaving: readonly Departure[], heard: readonly Cue[]): () => void {
  const sources = leaving.map(({ seat }) => measured(fanOf(seat)));
  return () => {
    const wait = waiting();
    if (leaving.length === 0) {
      sound(heard.filter(cue => cue !== 'turn'), 0);
      sound(heard.filter(cue => cue === 'turn'), wait);
      return;
    }
    framed(leaving, wait);
    leaving.forEach(({ card, to }, index) => {
      const delay = wait + index * STAGGER;
      launch(`#${to} [data-card="${String(card)}"]`, entry(sources, index, 'card source'), delay);
      sound([to === 'pile' ? 'discard' : 'meld'], delay + FLIGHT);
    });
    const done = wait + landing(leaving.length);
    hold(done);
    sound(heard.filter(cue => cue !== 'meld' && cue !== 'discard'), done);
  };
}
