import assert from 'node:assert/strict';
import test from 'node:test';
import { command } from '../src/worker/parse.ts';

test('well formed commands are accepted', () => {
  assert.deepEqual(command('{"type":"draw"}'), { type: 'draw' });
  assert.deepEqual(command('{"type":"join","name":"Zia Pina","token":null}'), { type: 'join', name: 'Zia Pina', token: null });
  assert.deepEqual(command('{"type":"meld","groups":[[1,2,3]]}'), { type: 'meld', groups: [[1, 2, 3]] });
  assert.deepEqual(command('{"type":"swap","meld":0,"card":107}'), { type: 'swap', meld: 0, card: 107 });
});

test('malformed commands are refused', () => {
  for (const text of ['nope', '[]', 'null', '{"type":"cheat"}', '{"type":"discard","card":108}', '{"type":"discard","card":1.5}',
    '{"type":"attach","meld":-1,"cards":[1]}', '{"type":"meld","groups":[[1],[2],[3],[4],[5],[6],[7]]}',
    '{"type":"join","name":"Anna","token":"short"}', '{"type":"join","name":" Anna","token":null}',
    '{"type":"join","name":"<script>","token":null}', '{"type":"join","name":"abcdefghijklmnopq","token":null}'])
    assert.throws(() => command(text), /messaggio non valido|il nome/, text);
});
