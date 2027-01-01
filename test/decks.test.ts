import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { parse } from 'node:path';
import test from 'node:test';
import { gamePages } from '../scripts/pages.ts';
import { withPhoneCards } from '../scripts/pictures.ts';
import { allWon, condition, DECKS, deckNamed, decksWon, FAMILIES, familyOf, FRENCH, isOpen } from '../src/client/decks.ts';
import { CUTS } from '../src/phone.ts';

function names(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).filter(file => file.isFile()).map(({ name }) => parse(name).name).sort();
}

function open(streak: Parameters<typeof isOpen>[1]): number {
  return DECKS.filter(deck => isOpen(deck, streak)).length;
}

test('every deck has all the cards of its family, drawn and rendered', () => {
  for (const deck of DECKS) {
    const { classic } = familyOf(deck);
    assert.equal(names(`site/${classic.folder}`).length, classic === FRENCH.classic ? 54 : 40);
    for (const root of ['site', 'cards']) assert.deepEqual(names(`${root}/${deck.folder}`), names(`site/${classic.folder}`), deck.folder);
  }
  for (const { folder } of FRENCH.decks) for (const cut of CUTS) assert.deepEqual(names(`site/${folder}/${cut}`), names(`site/${FRENCH.classic.folder}`), `${folder}/${cut}`);
});

test('the pages show the phone cards on phones, and leave the Neapolitan ones alone', () => {
  const html = withPhoneCards('<img src="/cards/KH.webp" alt="re di cuori"><img src="/napoletane/D1.webp" alt="">');
  assert.match(html, /^<picture><source media="[^"]+" srcset="\/cards\/hand\/KH\.webp"><img src="\/cards\/KH\.webp" alt="re di cuori"><\/picture><img src="\/napoletane\/D1\.webp" alt="">$/u);
});

test('decks open with the account and with the days in a row', () => {
  assert.deepEqual([null, 0, 1, 2, 3, 9].map(best => open(best === null ? null : { days: 1, best })), [17, 19, 19, 21, 23, 23]);
  assert.deepEqual([allWon({ days: 0, best: 2 }), allWon({ days: 0, best: 3 })], [false, true]);
});

test('a deck of each family is won only on the day that opens it', () => {
  const won = (before: number, best: number): string[] => decksWon(before, { days: best, best }).map(({ folder }) => folder);
  assert.deepEqual([won(0, 1), won(1, 2), won(2, 2), won(2, 3), won(3, 4)], [[], ['piacentine-farnese', 'francesi-deco'], [], ['siciliane-notte', 'francesi-notte'], []]);
});

test('a locked deck says what it takes', () => {
  const told = (folder: string, signed: boolean): string => {
    const deck = deckNamed(folder);
    assert.ok(deck !== null);
    return condition(deck, signed);
  };
  assert.deepEqual([told('siciliane-maiolica', false), told('piacentine-farnese', false), told('siciliane-notte', true)], ['accedi', 'accedi e gioca 2 giorni di fila', 'gioca 3 giorni di fila']);
});

void test('every page deals a family of cards that exists', async () => {
  const site = new URL('../site/', import.meta.url);
  const pages = (await readdir(site, { recursive: true })).filter(file => file.endsWith('.html'));
  const written = await Promise.all(pages.map(async file => [...(await readFile(new URL(file, site), 'utf8')).matchAll(/data-family="([^"]*)"/gu)].map(([, name]) => name)));
  const dealt = [...written.flat(), ...(await gamePages()).flatMap(({ html }) => [...html.matchAll(/data-family="([^"]*)"/gu)].map(([, name]) => name))];
  assert.ok(written.flat().length >= 3);
  for (const name of dealt) assert.ok(FAMILIES.some(family => family.name === name), name);
});
