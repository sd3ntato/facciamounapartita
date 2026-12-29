import { suitName } from '../../game/neapolitan.ts';
import { CRICCA } from '../../marafone/play.ts';
import type { TableView } from '../../marafone/table.ts';
import { showBubble } from '../bubbles.ts';
import { sound } from '../sounds.ts';

const READ = 4000;

function spoken(old: TableView, now: TableView): { readonly seat: number; readonly text: string } | null {
  const [first] = now.trick;
  const words = now.word !== null && now.word !== old.word && first !== undefined ? [now.word] : [];
  const cricca = now.cricca !== null && old.cricca === null ? [`maraffa: +${String(CRICCA)}`] : [];
  if (now.cricca !== null && now.cricca !== first?.seat && cricca.length > 0) return { seat: now.cricca, text: cricca.join('') };
  const said = [...words, ...cricca];
  return first === undefined || said.length === 0 ? null : { seat: first.seat, text: said.join(', ') };
}

export function announce(old: TableView | null, now: TableView | null): void {
  if (old === null || now === null || old.outcome !== null) return;
  const said = old.trump === null && now.trump !== null ? { seat: now.namer, text: `briscola: ${suitName(now.trump)}` } : spoken(old, now);
  if (said === null) return;
  showBubble(said.seat, said.text, READ);
  sound(['word'], 0);
}
