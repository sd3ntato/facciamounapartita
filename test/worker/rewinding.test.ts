import assert from 'node:assert/strict';
import test from 'node:test';
import { apply } from '../../src/game/command.ts';
import { drafted } from '../../src/game/recording.ts';
import type { Room } from '../../src/game/room.ts';
import { admit } from '../../src/game/seats.ts';
import type { Play } from '../../src/scala40/moves.ts';
import type { Game } from '../../src/scala40/state.ts';
import type { TableView } from '../../src/scala40/table.ts';
import type { Board } from '../../src/worker/board.ts';
import { emptyRoom } from '../../src/worker/keeping.ts';
import { remember } from '../../src/worker/rewinding.ts';
import { SCALA40_KIND } from '../../src/worker/scala40.ts';

function moved(recorded: boolean, unsaved: boolean, move: (game: Game) => Game): Room<Game> {
  const room = emptyRoom<Game>(4);
  admit(room, 'Anna', null, null);
  apply(SCALA40_KIND.rules, room, 0, { type: 'bot', level: 'easy' }, () => true);
  apply(SCALA40_KIND.rules, room, 0, { type: 'start' }, () => true);
  if (!recorded) room.recording = null;
  const draft = drafted(room);
  assert.ok(draft.game);
  draft.game = move(draft.game);
  remember({ room, unsaved } as Board<Game, Play, TableView>, draft, 0, { type: 'draw' });
  return draft;
}

test('a move can be taken back only in a hand that is being recorded', () => {
  const draw = (game: Game): Game => SCALA40_KIND.rules.play(game, 0, { type: 'draw' });
  assert.deepEqual([moved(true, false, draw)].map(({ past, recording }) => [past, recording?.steps.length]), [[1, 1]]);
  assert.deepEqual([moved(false, false, draw)].map(({ past, recording }) => [past, recording]), [[0, null]]);
});

test('a group dropped where it was last seen moving is recorded, a move that changes nothing is not', () => {
  const same = (game: Game): Game => game;
  assert.deepEqual([moved(true, true, same), moved(true, false, same)].map(({ past, recording }) => [past, recording?.steps.length]), [[0, 1], [0, 0]]);
});
