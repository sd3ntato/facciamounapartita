import type { Room } from '../game/room.ts';
import type { GameName, Rules } from '../game/rules.ts';

export interface Kind<Game, Play, Table> {
  readonly name: GameName;
  readonly rules: Rules<Game, Play, Table>;
  readonly parse: (body: Record<string, unknown>) => Play;
  readonly fleeting: (move: Play) => boolean;
  readonly mended: (room: Room<Game>) => Room<Game>;
}
