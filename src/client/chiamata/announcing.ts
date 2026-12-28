import type { TableView } from '../../chiamata/table.ts';
import type { AnyView } from '../../views.ts';
import { showBubble } from '../bubbles.ts';
import { seatName } from '../seat.ts';
import { sound } from '../sounds.ts';
import { cardName, theRank } from './names.ts';

const READ = 4000;

function revealed(view: AnyView, { best, partner }: TableView): string {
  if (partner === best?.seat) return 'gioco da solo';
  if (best === null) throw new Error('nobody has called a card');
  return `sto con ${seatName(view, best.seat)}`;
}

export function announce(view: AnyView, old: TableView | null, now: TableView | null): void {
  if (old === null || now === null || old.outcome !== null || now.best === null) return;
  const words = old.called === null && now.called !== null
    ? { seat: now.best.seat, text: `chiamo ${theRank(now.best.rank)} ${cardName(now.called).split(' ').slice(1).join(' ')}` }
    : old.partner === null && now.partner !== null && now.called !== null ? { seat: now.partner, text: revealed(view, now) } : null;
  if (words === null) return;
  showBubble(words.seat, [words.text], READ);
  sound(['word'], 0);
}
