import assert from 'node:assert/strict';
import test from 'node:test';
import { command } from '../src/worker/parse.ts';

test('well formed commands are accepted', () => {
  assert.deepEqual(command('{"type":"draw"}'), { type: 'draw' });
  assert.deepEqual(command('{"type":"join","name":"Zia Pina","token":null}'), { type: 'join', name: 'Zia Pina', token: null });
  assert.deepEqual(command('{"type":"stage","groups":[{"key":4,"cards":[1,2,3],"at":{"x":0.5,"y":0}}]}'), { type: 'stage', groups: [{ key: 4, cards: [1, 2, 3], at: { x: 0.5, y: 0 } }] });
  assert.deepEqual(command('{"type":"place","meld":2,"at":{"x":1,"y":0.25}}'), { type: 'place', meld: 2, at: { x: 1, y: 0.25 } });
  assert.deepEqual(command('{"type":"swap","meld":0,"card":107}'), { type: 'swap', meld: 0, card: 107 });
  assert.deepEqual(command('{"type":"cursor","pointer":{"zone":"hand","x":0.5,"y":1,"carrying":true}}'), { type: 'cursor', pointer: { zone: 'hand', x: 0.5, y: 1, carrying: true } });
});

test('malformed commands are refused', () => {
  for (const text of ['nope', '[]', 'null', '{"type":"cheat"}', '{"type":"discard","card":108}', '{"type":"cursor","pointer":{"zone":"table","x":1.5,"y":0,"carrying":false}}', '{"type":"cursor","pointer":{"zone":"sky","x":0,"y":0,"carrying":false}}', '{"type":"place","meld":0,"at":{"x":1.5,"y":0}}',
    '{"type":"attach","meld":-1,"cards":[1]}', '{"type":"stage","groups":[{"key":1,"cards":[1],"at":null}]}',
    '{"type":"join","name":"Anna","token":"short"}', '{"type":"join","name":" Anna","token":null}',
    '{"type":"join","name":"<script>","token":null}', '{"type":"join","name":"abcdefghijklmnopq","token":null}'])
    assert.throws(() => command(text), /messaggio non valido|il nome/, text);
});
