import { type Box, touching } from '../geometry.ts';
import type { Spot, Target } from './target.ts';

interface Pull {
  readonly spot: Spot;
  readonly strength: number;
}

function boxOf({ x, y, width: w, height: h }: DOMRect): Box {
  return { x, y, w, h };
}

export function pulled(carried: DOMRect, selector: string, wanted: (element: HTMLElement) => Target | null): Spot | null {
  const pulls = [...document.querySelectorAll<HTMLElement>(selector)].flatMap((element): Pull[] => {
    const strength = touching(boxOf(carried), boxOf(element.getBoundingClientRect()));
    const target = strength === 0 ? null : wanted(element);
    return target === null ? [] : [{ spot: { element, target }, strength }];
  });
  return pulls.sort((a, b) => b.strength - a.strength)[0]?.spot ?? null;
}
