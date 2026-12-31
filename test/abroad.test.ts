import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { translated, translatedPage } from '../scripts/abroad/translating.ts';
import { PAGE } from '../scripts/english/markup.ts';
import { worded } from '../scripts/english/wording.ts';
import { CODE } from '../scripts/english/words.ts';
import { worded as wordedInFrench } from '../scripts/french/wording.ts';
import { CODE as FRENCH } from '../scripts/french/words.ts';
import { placeIn } from '../scripts/places.ts';
import { languageOf, preferred } from '../src/languages.ts';

void test('sentences change language inside the code, places included', () => {
  const words = { '{0} vinto {1}': '{1} won', ha: 'has', carta: 'card' };
  assert.equal(translated('a.ts', 'const a = `${one ? \'ha\' : \'x\'} vinto ${two}`;\nconst b = \'ha\' + \'carta\';', words), 'const a = `${two} won`;\nconst b = `has` + `card`;');
});

void test('folders, imports and types keep their names', () => {
  const source = 'import { a } from \'carte\';\ntype B = \'carte\';\nconst c = { folder: \'carte\', name: \'carte\' };';
  assert.equal(translated('a.ts', source, { carte: 'cards' }), source.replace('name: \'carte\'', 'name: `cards`'));
});

void test('a sentence without a translation, or a translation without a sentence, stops the build', () => {
  assert.throws(() => translated('a.ts', 'say(\'tocca a te\');', {}), /has no translation/);
  assert.throws(() => translated('a.ts', 'say(\'x\');', { 'tocca a te': 'your turn' }), /never says/);
  assert.throws(() => translatedPage('<p>tocca a te</p>', {}), /has no translation/);
});

void test('every word of the dictionaries is still said by its file', async () => {
  for (const [file, words] of [...Object.entries(CODE), ...Object.entries(FRENCH)]) assert.notEqual(translated(file, await readFile(new URL(`../${file}`, import.meta.url), 'utf8'), words), '');
});

void test('a page changes its text and its labels, and nothing else', () => {
  assert.equal(translatedPage('<p title="aiuto" class="gioca">gioca <b>{{size}}</b></p>', PAGE), '<p title="help" class="gioca">play <b>{{size}}</b></p>');
});

void test('what the table answers is told in the language of the page', () => {
  assert.deepEqual([worded('non è il tuo turno'), worded('Bot medio 2'), worded('Anna')], ['it’s not your turn', 'Medium bot 2', 'Anna']);
  assert.deepEqual([wordedInFrench('non è il tuo turno'), wordedInFrench('Bot medio 2')], ['ce n’est pas ton tour', 'Bot moyen 2']);
});

void test('English and French translate the same sentences of a file', () => {
  for (const [file, words] of Object.entries(FRENCH)) {
    const extra = file === 'src/client/boast.ts' ? ['!'] : [];
    assert.deepEqual(Object.keys(words).sort(), [...Object.keys(CODE[file] ?? {}), ...extra].sort(), file);
  }
});

void test('the table says the same things in English and in French', async () => {
  const [english, french] = await Promise.all(['english', 'french'].map(async folder => [...(await readFile(new URL(`../scripts/${folder}/wording.ts`, import.meta.url), 'utf8')).matchAll(/^ {2}'([^']+)':/gmu)].map(([, said]) => said).sort()));
  assert.deepEqual(french, english?.filter(said => said !== 'con quella carta devi prendere' && said !== 'con quella carta non puoi prendere quelle'));
});

void test('a page points to its twins, and only where they exist', () => {
  const { alternates, tongue } = placeIn('fr', 'belote', '/regole');
  assert.deepEqual([...alternates.matchAll(/hreflang="([^"]+)" href="https:\/\/facciamounapartita\.it([^"]+)"/gu)].map(([, language, address]) => [language, address]), [['it', '/belote/regole'], ['en', '/en/belote/rules'], ['fr', '/fr/belote/regles'], ['x-default', '/en/belote/rules']]);
  assert.match(tongue, /href="\/belote\/regole".*href="\/en\/belote\/rules"/u);
  assert.doesNotMatch(placeIn('it', 'scopa', '').alternates, /hreflang="fr"/u);
  assert.equal(placeIn('it', 'burraco', '').alternates, '');
});

void test('the language is the first of the browser’s that the site speaks', () => {
  assert.deepEqual([preferred(['de-CH', 'fr-CH', 'en']), preferred(['es']), preferred(['en-US', 'it']), languageOf('IT-it'), languageOf('')], ['fr', null, 'en', 'it', null]);
});
