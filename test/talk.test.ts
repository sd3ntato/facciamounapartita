import assert from 'node:assert/strict';
import test from 'node:test';
import { agreeing, hearing, refusing, SILENT } from '../src/client/chatting.ts';
import { validText } from '../src/talk.ts';
import { talk } from '../src/worker/fields.ts';

const HELLO = { kind: 'text', text: 'ciao' } as const;
const ASK = { kind: 'open', asking: true } as const;

test('free text is shown only when both said yes', () => {
  assert.equal(hearing(SILENT, 'Bea', HELLO).reaction, null);
  const asked = hearing(SILENT, 'Bea', ASK);
  assert.deepEqual([asked.reaction, asked.answer, hearing(asked.consent, 'Bea', HELLO).reaction], ['ask', null, null]);
  assert.equal(hearing(agreeing(SILENT), 'Bea', HELLO).reaction, null);
  assert.equal(hearing(agreeing(asked.consent), 'Bea', HELLO).reaction, 'text');
  assert.equal(hearing(agreeing(asked.consent), 'Ciro', HELLO).reaction, null);
});

test('who asked hears the yes and the no, and answers only a question', () => {
  const waiting = agreeing(SILENT);
  const yes = hearing(waiting, 'Bea', ASK);
  assert.deepEqual([yes.reaction, yes.answer, yes.consent.theirs], ['ready', { kind: 'open', asking: false }, ['Bea']]);
  assert.equal(hearing(yes.consent, 'Bea', { kind: 'open', asking: false }).answer, null);
  assert.equal(hearing(waiting, 'Bea', { kind: 'close' }).reaction, 'declined');
  assert.equal(hearing(yes.consent, 'Bea', { kind: 'close' }).reaction, 'closed');
});

test('who said no is not asked again by the same player', () => {
  const refused = refusing(hearing(SILENT, 'Bea', ASK).consent);
  const again = hearing(refused, 'Bea', ASK);
  assert.deepEqual([again.reaction, again.answer], [null, { kind: 'close' }]);
  assert.equal(hearing(refused, 'Ciro', ASK).reaction, 'ask');
});

test('who closed the chat is not asked again, and the other goes back to not chatting', () => {
  const both = hearing(agreeing(SILENT), 'Bea', ASK).consent;
  assert.equal(hearing(refusing(both), 'Bea', ASK).reaction, null);
  assert.deepEqual(hearing(both, 'Bea', { kind: 'close' }).consent, SILENT);
});

test('texts are short, on one line and without links', () => {
  for (const good of ['ciao', 'ciao.come stai?', 'bella! 👏🏽', 'a'.repeat(80), 'perché no… 😄']) assert.equal(validText(good), true, good);
  for (const bad of ['', ' ciao', 'a'.repeat(81), 'a\nb', 'http://x', 'vieni su sito.com', 'www.x', 'a\u202eb']) assert.equal(validText(bad), false, bad);
});

test('the server passes on only what the page can send', () => {
  assert.deepEqual(talk({ kind: 'phrase', phrase: 0 }), { kind: 'phrase', phrase: 0 });
  for (const bad of [{ kind: 'phrase', phrase: 99 }, { kind: 'text', text: 'sito.com' }, { kind: 'open' }, { kind: 'altro' }, null]) assert.throws(() => talk(bad));
});
