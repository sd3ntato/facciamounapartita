import { face } from './face.ts';
import { glide } from './glide.ts';
import { measured } from './landing.ts';
import { still } from './motion.ts';
import { pileOf } from './won.ts';

export const SWEEP = 500;

export function sweep(cards: readonly number[], place: string, taker: number): () => void {
  const lying = cards.map(card => ({ card, box: measured(`${place} [data-card="${String(card)}"]`) }));
  const width = Math.max(...lying.map(({ box }) => box.width));
  return () => {
    if (still()) return;
    const to = measured(pileOf(taker));
    for (const { card, box } of lying) glide(face(card), box, to, width, SWEEP);
  };
}
