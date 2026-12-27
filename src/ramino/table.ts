import type { Game } from '../scala40/state.ts';
import { tableView as laidView, type TableView } from '../scala40/table.ts';

export function tableView(game: Game, seat: number | null): TableView {
  return { ...laidView(game, seat), game: 'ramino', draft: seat === game.turn ? game.draft : [] };
}
