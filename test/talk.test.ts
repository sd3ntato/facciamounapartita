import assert from 'node:assert/strict';
import test from 'node:test';
import { agreeing, among, type Consent, hearing as hearingAmong, type Heard, refusing, SILENT } from '../src/client/chatting.ts';
import { type Talk, validText } from '../src/talk.ts';
import { talk } from '../src/worker/fields.ts';

const HELLO = { kind: 'text', text: 'ciao' } as const;
const ASK = { kind: 'open', asking: true } as const;

function hearing(consent: Consent, name: string, talk: Talk): Heard {
  return hearingAmong(consent, name, talk, ['Bea']);
}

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
  assert.deepEqual(hearing(both, 'Bea', { kind: 'close' }).consent, { ...SILENT, declined: ['Bea'] });
});

test('at a table of three one no leaves the question open for the other', () => {
  const others = ['Bea', 'Ciro'];
  const asked = hearingAmong(agreeing(SILENT), 'Ciro', { kind: 'close' }, others);
  assert.deepEqual([asked.reaction, asked.consent.mine], ['declined', true]);
  assert.equal(hearingAmong(asked.consent, 'Bea', { kind: 'close' }, others).consent.mine, false);
  const answered = hearingAmong(asked.consent, 'Bea', { kind: 'open', asking: false }, others);
  assert.deepEqual([answered.reaction, hearingAmong(answered.consent, 'Bea', HELLO, others).reaction], ['ready', 'text']);
});

test('a yes meant for somebody else asks nothing, and is remembered', () => {
  const overheard = hearing(SILENT, 'Bea', { kind: 'open', asking: false });
  assert.deepEqual([overheard.reaction, overheard.answer], [null, null]);
  assert.equal(hearing(agreeing(overheard.consent), 'Bea', HELLO).reaction, 'text');
});

test('who comes back without having agreed is asked again', () => {
  const both = hearing(agreeing(SILENT), 'Bea', ASK).consent;
  const back = hearing(both, 'Bea', { kind: 'back' });
  assert.deepEqual([back.consent.mine, back.consent.theirs, back.answer], [true, [], ASK]);
});

test('a no to one player survives a yes to another', () => {
  const others = ['Bea', 'Ciro'];
  const refused = refusing(hearingAmong(SILENT, 'Ciro', ASK, others).consent);
  const chatting = agreeing(hearingAmong(refused, 'Bea', ASK, others).consent);
  const again = hearingAmong(chatting, 'Ciro', ASK, others);
  assert.deepEqual([again.answer, hearingAmong(again.consent, 'Ciro', HELLO, others).reaction], [{ kind: 'close' }, null]);
});

test('who left the table takes their yes along', () => {
  const both = hearing(agreeing(SILENT), 'Bea', ASK).consent;
  assert.deepEqual([among(both, ['Ciro']).theirs, among(both, ['Bea', 'Ciro']).theirs], [[], ['Bea']]);
});

test('a question taken back is withdrawn', () => {
  assert.equal(hearing(hearing(SILENT, 'Bea', ASK).consent, 'Bea', { kind: 'close' }).reaction, 'withdrawn');
});

test('texts are short, on one line and without links', () => {
  for (const good of ['ciao', 'ciao.come stai?', 'ciao.io sono Marco', 'bella! 👏🏽', 'a'.repeat(80), 'perché no… 😄']) assert.equal(validText(good), true, good);
  for (const bad of ['', ' ciao', 'a'.repeat(81), 'a\nb', 'http://x', 'vieni su sito.com', 'www.x', 't.me/x', 'sito.shop', 'sito。com', 'bit．ly/abc', 'a\u202eb']) assert.equal(validText(bad), false, bad);
});

test('the server passes on only what the page can send', () => {
  assert.deepEqual(talk({ kind: 'phrase', phrase: 0 }), { kind: 'phrase', phrase: 0 });
  for (const bad of [{ kind: 'phrase', phrase: 99 }, { kind: 'text', text: 'sito.com' }, { kind: 'open' }, { kind: 'altro' }, null]) assert.throws(() => talk(bad));
});
