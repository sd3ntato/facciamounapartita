import assert from 'node:assert/strict';
import test from 'node:test';
import { command as anyCommand, queueOrder } from '../src/worker/parse.ts';
import { parse } from '../src/worker/scala40.ts';

function command(text: string): unknown {
  const order = anyCommand(text, parse);
  return order.type === 'play' ? order.play : order;
}

test('well formed commands are accepted', () => {
  assert.deepEqual(command('{"type":"draw"}'), { type: 'draw' });
  assert.deepEqual(command('{"type":"join","name":"Zia Pina","session":null}'), { type: 'join', name: 'Zia Pina', session: null });
  assert.deepEqual(command('{"type":"resume","token":null,"session":"a.b.c"}'), { type: 'resume', token: null, session: 'a.b.c' });
  assert.deepEqual(command('{"type":"stage","groups":[{"key":4,"cards":[1,2,3],"at":{"x":0.5,"y":0}}],"live":true}'), { type: 'stage', groups: [{ key: 4, cards: [1, 2, 3], at: { x: 0.5, y: 0 } }], live: true });
  assert.deepEqual(command('{"type":"place","meld":2,"at":{"x":1,"y":0.25},"live":false}'), { type: 'place', meld: 2, at: { x: 1, y: 0.25 }, live: false });
  assert.deepEqual(command('{"type":"swap","meld":0,"card":107}'), { type: 'swap', meld: 0, card: 107 });
  assert.deepEqual(command('{"type":"cursor","pointer":{"zone":"hand","x":0.5,"y":1,"carrying":true}}'), { type: 'cursor', pointer: { zone: 'hand', x: 0.5, y: 1, carrying: true } });
});

test('every card of a full hand can lie on the table by itself', () => {
  const loose = (count: number): string => JSON.stringify({ type: 'stage', groups: Array.from({ length: count }, (_, key) => ({ key, cards: [key], at: { x: 0.5, y: 0.5 } })), live: false });
  assert.equal((command(loose(14)) as { type: string }).type, 'stage');
  assert.throws(() => command(loose(15)), /messaggio non valido/);
});

test('malformed commands are refused', () => {
  for (const text of ['nope', '[]', 'null', '{"type":"cheat"}', '{"type":"discard","card":108}', '{"type":"cursor","pointer":{"zone":"table","x":1.5,"y":0,"carrying":false}}', '{"type":"cursor","pointer":{"zone":"sky","x":0,"y":0,"carrying":false}}', '{"type":"place","meld":0,"at":{"x":1.5,"y":0}}',
    '{"type":"attach","meld":-1,"cards":[1]}', '{"type":"stage","groups":[{"key":1,"cards":[1],"at":null}]}',
    '{"type":"resume","token":"short","session":null}', '{"type":"join","name":" Anna","session":null}', '{"type":"join","name":"Anna","session":"not a jwt"}',
    '{"type":"join","name":"<script>","session":null}', '{"type":"join","name":"abcdefghijklmnopq","session":null}'])
    assert.throws(() => command(text), /messaggio non valido|il nome/, text);
});

test('the queue reads who waits, who looks while playing and who accepts', () => {
  const asked = { name: 'Anna', session: null, size: 2, device: 'a'.repeat(22) };
  for (const type of ['queue', 'seek']) assert.deepEqual(queueOrder(JSON.stringify({ type, ...asked })), { type, ...asked });
  assert.deepEqual(queueOrder('{"type":"accept"}'), { type: 'accept' });
  const watch = { type: 'watch', session: null, size: 2, device: asked.device };
  assert.deepEqual(queueOrder(JSON.stringify(watch)), watch);
  assert.throws(() => queueOrder(JSON.stringify({ ...watch, device: 'short' })));
  for (const wrong of [{ type: 'join', ...asked }, { type: 'seek', ...asked, size: 3 }, { ...asked }]) assert.throws(() => queueOrder(JSON.stringify(wrong)));
});
