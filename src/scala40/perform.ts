import { lifted, place, stage } from '../game/laid.ts';
import { discard } from './discard.ts';
import { draw, take, undo } from './draw.ts';
import type { Play } from './moves.ts';
import { attach, swap } from './play.ts';
import { commit, open } from './staging.ts';
import type { Game } from './state.ts';
import { playing } from './turns.ts';

function lift(game: Game, ids: readonly number[]): void {
  game.draft = lifted(game.draft, ids);
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'undo': return undo(game, seat);
    case 'attach': lift(game, move.cards); open(game, seat); attach(game, seat, move.meld, move.cards); return game;
    case 'swap': lift(game, [move.card]); open(game, seat); swap(game, seat, move.meld, move.card); return game;
    case 'stage': stage(game, playing(game, seat), move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'discard': lift(game, [move.card]); commit(game, seat); discard(game, seat, move.card); return game;
  }
}
