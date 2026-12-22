import type { Thrown } from '../../briscola/state.ts';
import { face } from '../face.ts';
import { measured } from '../landing.ts';
import { still } from '../motion.ts';

export const SWEEP = 380;
const SHRUNK = 0.35;

export function sweep(trick: readonly Thrown[], taker: number): () => void {
  const lying = trick.map(({ card }) => ({ card, box: measured(`#trick [data-card="${String(card)}"]`) }));
  return () => {
    if (still()) return;
    const to = measured(`[data-seat="${String(taker)}"] .tag`);
    for (const { card, box } of lying) {
      const leaving = face(card);
      leaving.classList.add('ghost', 'swept');
      leaving.style.width = `${String(box.width)}px`;
      document.body.append(leaving);
      const x = to.left + to.width / 2 - box.width / 2;
      const y = to.top + to.height / 2 - box.height / 2;
      const flight = leaving.animate([
        { transform: `translate(${String(box.left)}px, ${String(box.top)}px)`, opacity: 1 },
        { transform: `translate(${String(x)}px, ${String(y)}px) scale(${String(SHRUNK)})`, opacity: 0 },
      ], { duration: SWEEP, easing: 'ease-in', fill: 'forwards' });
      flight.addEventListener('finish', () => { leaving.remove(); });
    }
  };
}
