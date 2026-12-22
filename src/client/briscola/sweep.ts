import type { Thrown } from '../../briscola/state.ts';
import { face } from '../face.ts';
import { measured } from '../landing.ts';
import { still } from '../motion.ts';
import { pileOf } from '../won.ts';

export const SWEEP = 500;

export function sweep(trick: readonly Thrown[], taker: number): () => void {
  const lying = trick.map(({ card }) => ({ card, box: measured(`#trick [data-card="${String(card)}"]`) }));
  const width = Math.max(...lying.map(({ box }) => box.width));
  return () => {
    if (still()) return;
    const to = measured(pileOf(taker));
    const aside = to.width > to.height;
    const landing = `rotate(${aside ? '90' : '0'}deg) scale(${String((aside ? to.height : to.width) / width)})`;
    for (const { card, box } of lying) {
      const leaving = face(card);
      leaving.classList.add('ghost', 'swept');
      leaving.style.width = `${String(box.width)}px`;
      document.body.append(leaving);
      const x = to.left + to.width / 2 - box.width / 2;
      const y = to.top + to.height / 2 - box.height / 2;
      const flight = leaving.animate([
        { transform: `translate(${String(box.left)}px, ${String(box.top)}px)`, opacity: 1 },
        { transform: `translate(${String(x)}px, ${String(y)}px) ${landing}`, opacity: 1 },
      ], { duration: SWEEP, easing: 'ease-in-out', fill: 'forwards' });
      flight.addEventListener('finish', () => { leaving.remove(); });
    }
  };
}
