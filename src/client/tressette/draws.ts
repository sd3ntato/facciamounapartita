import type { Thrown } from '../../game/trick.ts';
import type { TableView } from '../../tressette/table.ts';

export function shownDraws({ drawn, trick, outcome }: TableView, you: number | null): Thrown[] {
  if (outcome !== null) return [];
  return drawn.filter(({ seat, card }) => seat !== you && !trick.some(thrown => thrown.card === card));
}
