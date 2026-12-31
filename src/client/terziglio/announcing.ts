import { cardName } from '../../game/neapolitan.ts';
import type { TableView } from '../../terziglio/table.ts';
import { showBubble } from '../bubbles.ts';
import { sound } from '../sounds.ts';

const READ = 4000;

export function announce(old: TableView | null, now: TableView | null): void {
  const asked = now?.asked ?? null;
  if (old === null || now === null || now.best === null || asked === null || old.asked !== null || old.outcome !== null) return;
  showBubble(now.best.seat, `chiedo ${cardName(asked.card)}`, READ);
  if (asked.holder !== null) showBubble(asked.holder, 'ce l’ho io', READ);
  sound(['word'], 0);
}
